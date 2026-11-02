import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import {
  auditLogs,
  loginAttempts,
  passwordTokens,
  sessions,
  users,
} from "@/db/schema";
import { hashPassword } from "./password";
import { sendPasswordMail } from "./mail";

export function passwordTokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
export function validPasswordToken(token: string) {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}

// Atomic counters shared across processes. The key includes a purpose namespace.
export async function allowPasswordRequest(key: string, maximum = 5) {
  const hash = passwordTokenHash(`password-mail:${key}`);
  const now = new Date();
  const cutoff = new Date(now.getTime() - 15 * 60 * 1000);
  const [row] = await getDatabase()
    .insert(loginAttempts)
    .values({
      keyHash: hash,
      attempts: 1,
      windowStartedAt: now,
      lastAttemptAt: now,
    })
    .onConflictDoUpdate({
      target: loginAttempts.keyHash,
      set: {
        attempts: sql`case when ${loginAttempts.windowStartedAt} < ${cutoff.toISOString()} then 1 else ${loginAttempts.attempts} + 1 end`,
        windowStartedAt: sql`case when ${loginAttempts.windowStartedAt} < ${cutoff.toISOString()} then ${now.toISOString()} else ${loginAttempts.windowStartedAt} end`,
        lastAttemptAt: now,
      },
    })
    .returning({ attempts: loginAttempts.attempts });
  return row.attempts <= maximum;
}
export async function issuePasswordLink(userId: string, invitation: boolean) {
  const token = randomBytes(32).toString("base64url"),
    hash = passwordTokenHash(token);
  const recipient = await getDatabase().transaction(async (tx) => {
    const [user] = await tx
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .for("update");
    if (!user?.email || user.status !== "active") return null;
    const values = {
      userId,
      tokenHash: hash,
      email: user.email,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      createdAt: new Date(),
    };
    await tx
      .insert(passwordTokens)
      .values(values)
      .onConflictDoUpdate({ target: passwordTokens.userId, set: values });
    return user.email;
  });
  if (!recipient)
    throw new Error("Kasutajal puudub e-post või konto on blokeeritud.");
  try {
    await sendPasswordMail(recipient, token, invitation);
  } catch {
    await getDatabase()
      .delete(passwordTokens)
      .where(eq(passwordTokens.tokenHash, hash));
    throw new Error("Kirja saatmine ebaõnnestus. Proovi uuesti.");
  }
}
export async function consumePasswordLink(token: string, password: string) {
  if (!validPasswordToken(token)) return false;
  const hash = passwordTokenHash(token),
    db = getDatabase();
  const [candidate] = await db
    .select()
    .from(passwordTokens)
    .where(
      and(
        eq(passwordTokens.tokenHash, hash),
        gt(passwordTokens.expiresAt, new Date()),
      ),
    );
  if (!candidate) return false;
  const passwordHash = await hashPassword(password);
  return db.transaction(async (tx) => {
    const [user] = await tx
      .select()
      .from(users)
      .where(eq(users.id, candidate.userId))
      .for("update");
    if (!user || user.status !== "active" || user.email !== candidate.email)
      return false;
    const used = await tx
      .delete(passwordTokens)
      .where(
        and(
          eq(passwordTokens.userId, user.id),
          eq(passwordTokens.tokenHash, hash),
          gt(passwordTokens.expiresAt, new Date()),
        ),
      )
      .returning({ id: passwordTokens.userId });
    if (!used.length) return false;
    await tx
      .update(users)
      .set({
        passwordHash,
        mustChangePassword: false,
        emailVerifiedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));
    await tx.delete(sessions).where(eq(sessions.userId, user.id));
    await tx.insert(auditLogs).values({
      actorUserId: user.id,
      action: "user.password_recovered",
      entityType: "user",
      entityId: user.id,
    });
    return true;
  });
}
