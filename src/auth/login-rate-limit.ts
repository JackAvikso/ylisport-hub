import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { loginAttempts } from "@/db/schema";

const WINDOW_MS = 15 * 60 * 1000;
const BLOCK_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

export function loginAttemptKey(
  username: string,
  remoteAddress: string,
): string {
  return createHash("sha256")
    .update(
      `${username.trim().toLowerCase()}|${remoteAddress.trim() || "unknown"}`,
    )
    .digest("hex");
}

export async function isLoginBlocked(
  keyHash: string,
  now = new Date(),
): Promise<boolean> {
  const [row] = await getDatabase()
    .select({
      attempts: loginAttempts.attempts,
      blockedUntil: loginAttempts.blockedUntil,
    })
    .from(loginAttempts)
    .where(eq(loginAttempts.keyHash, keyHash))
    .limit(1);
  return Boolean(
    row &&
    row.attempts >= MAX_ATTEMPTS &&
    row.blockedUntil &&
    row.blockedUntil > now,
  );
}

export async function recordFailedLogin(
  keyHash: string,
  now = new Date(),
): Promise<void> {
  const db = getDatabase();
  const [row] = await db
    .select()
    .from(loginAttempts)
    .where(eq(loginAttempts.keyHash, keyHash))
    .limit(1);
  const windowExpired =
    !row || now.getTime() - row.windowStartedAt.getTime() > WINDOW_MS;
  const attempts = windowExpired ? 1 : row.attempts + 1;
  const blockedUntil =
    attempts >= MAX_ATTEMPTS ? new Date(now.getTime() + BLOCK_MS) : null;

  await db
    .insert(loginAttempts)
    .values({
      keyHash,
      attempts,
      windowStartedAt: windowExpired ? now : row.windowStartedAt,
      blockedUntil,
      lastAttemptAt: now,
    })
    .onConflictDoUpdate({
      target: loginAttempts.keyHash,
      set: {
        attempts,
        windowStartedAt: windowExpired ? now : row!.windowStartedAt,
        blockedUntil,
        lastAttemptAt: now,
      },
    });
}

export async function clearFailedLogins(keyHash: string): Promise<void> {
  await getDatabase()
    .delete(loginAttempts)
    .where(eq(loginAttempts.keyHash, keyHash));
}
