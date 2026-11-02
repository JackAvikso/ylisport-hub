import { and, count, eq, sql } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { auditLogs, eventUsers, users } from "@/db/schema";

export class AccountDeletionError extends Error {}
export async function deleteAccount(input: {
  actorId: string;
  userId: string;
  displayName: string;
  email: string | null;
}) {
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
      throw new AccountDeletionError(
        "Kontot saab kustutada ainult aktiivne süsteemi administraator.",
      );
    if (input.actorId === input.userId)
      throw new AccountDeletionError("Enda kontot ei saa kustutada.");
    const [target] = await tx
      .select()
      .from(users)
      .where(eq(users.id, input.userId))
      .for("update");
    if (!target)
      throw new AccountDeletionError(
        "Konto on juba eemaldatud. Värskenda lehte.",
      );
    if (
      (target.displayName ?? target.username) !== input.displayName ||
      target.email !== input.email
    )
      throw new AccountDeletionError(
        "Konto andmed on vahepeal muutunud. Värskenda lehte ja kinnita uuesti.",
      );
    if (target.isSystemAdmin && target.status === "active") {
      const [{ total }] = await tx
        .select({ total: count() })
        .from(users)
        .where(and(eq(users.isSystemAdmin, true), eq(users.status, "active")));
      if (total <= 1)
        throw new AccountDeletionError(
          "Viimast aktiivset süsteemi administraatorit ei saa kustutada.",
        );
    }
    const identity = {
      id: target.id,
      displayName: target.displayName ?? target.username,
      email: target.email,
    };
    // Preserve attribution before ON DELETE SET NULL removes the live user reference.
    await tx
      .update(auditLogs)
      .set({
        metadata: sql`coalesce(${auditLogs.metadata}, '{}'::jsonb) || jsonb_build_object('deletedActor', ${JSON.stringify(identity)}::jsonb)`,
      })
      .where(eq(auditLogs.actorUserId, target.id));
    const memberships = await tx
      .select({ eventId: eventUsers.eventId })
      .from(eventUsers)
      .where(eq(eventUsers.userId, target.id));
    await tx
      .insert(auditLogs)
      .values(
        [null, ...memberships.map((m) => m.eventId)].map((eventId) => ({
          eventId,
          actorUserId: actor.id,
          action: "user.deleted",
          entityType: "user",
          entityId: target.id,
          previousValue: identity,
        })),
      );
    // Auth/access references cascade; event data and attribution references use SET NULL.
    await tx.delete(users).where(eq(users.id, target.id));
  });
}

export function auditActorLabel(
  username: string | null,
  metadata: Record<string, unknown> | null,
): string {
  if (username) return username;
  const deleted = metadata?.deletedActor;
  if (
    deleted &&
    typeof deleted === "object" &&
    "id" in deleted &&
    "displayName" in deleted &&
    typeof deleted.id === "string" &&
    typeof deleted.displayName === "string"
  )
    return `${deleted.displayName} (kustutatud · ${deleted.id})`;
  return "Süsteem";
}
