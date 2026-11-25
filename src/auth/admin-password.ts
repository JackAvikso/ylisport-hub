import { and, eq, ne, sql } from "drizzle-orm";
import { hashPassword } from "@/auth/password";
import { getDatabase } from "@/db/client";
import { auditLogs, passwordTokens, sessions, users } from "@/db/schema";

export class AdminPasswordError extends Error {}

export async function setAccountPassword(input: {
  actorId: string;
  actorSessionId: string;
  userId: string;
  password: string;
}) {
  if (input.password.length < 12 || input.password.length > 256)
    throw new AdminPasswordError("Parool peab olema 12–256 märki pikk.");
  const passwordHash = await hashPassword(input.password);
  return getDatabase().transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended('system-account-lifecycle', 0))`,
    );
    const [actor] = await tx
      .select()
      .from(users)
      .where(eq(users.id, input.actorId))
      .for("update");
    if (!actor?.isSystemAdmin || actor.status !== "active")
      throw new AdminPasswordError(
        "Parooli saab määrata ainult aktiivne süsteemiadministraator.",
      );
    const [target] = await tx
      .select()
      .from(users)
      .where(eq(users.id, input.userId))
      .for("update");
    if (!target) throw new AdminPasswordError("Kasutajat ei leitud.");
    const ownAccount = input.userId === input.actorId;
    await tx
      .update(users)
      .set({
        passwordHash,
        mustChangePassword: !ownAccount,
        updatedAt: new Date(),
      })
      .where(eq(users.id, target.id));
    await tx.delete(passwordTokens).where(eq(passwordTokens.userId, target.id));
    await tx
      .delete(sessions)
      .where(
        ownAccount
          ? and(
              eq(sessions.userId, target.id),
              ne(sessions.id, input.actorSessionId),
            )
          : eq(sessions.userId, target.id),
      );
    await tx.insert(auditLogs).values({
      actorUserId: actor.id,
      action: "user.password_changed",
      entityType: "user",
      entityId: target.id,
      metadata: { mustChangePassword: !ownAccount },
    });
    return { mustChangePassword: !ownAccount };
  });
}
