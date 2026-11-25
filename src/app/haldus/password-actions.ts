"use server";

import { and, eq, ne } from "drizzle-orm";
import { hashPassword, verifyPassword } from "@/auth/password";
import { requireCurrentUser } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { passwordTokens, sessions, users } from "@/db/schema";

export type OwnPasswordState = { error?: string; success?: boolean };

export async function changeOwnPasswordAction(
  _previous: OwnPasswordState,
  formData: FormData,
): Promise<OwnPasswordState> {
  const user = await requireCurrentUser();
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  if (password !== confirmation) return { error: "Uued paroolid ei ühti." };
  if (password.length < 12 || password.length > 256)
    return { error: "Parool peab olema 12–256 märki pikk." };
  const db = getDatabase();
  const [account] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);
  if (
    !account?.passwordHash ||
    !(await verifyPassword(account.passwordHash, currentPassword))
  ) {
    return { error: "Praegune parool ei ole õige." };
  }
  const passwordHash = await hashPassword(password);
  return db.transaction(async (tx) => {
    const changed = await tx
      .update(users)
      .set({ passwordHash, mustChangePassword: false, updatedAt: new Date() })
      .where(
        and(
          eq(users.id, user.id),
          eq(users.passwordHash, account.passwordHash),
        ),
      )
      .returning({ id: users.id });
    if (!changed.length)
      return { error: "Parool on vahepeal muutunud. Proovi uuesti." };
    await tx.delete(passwordTokens).where(eq(passwordTokens.userId, user.id));
    await tx
      .delete(sessions)
      .where(
        and(eq(sessions.userId, user.id), ne(sessions.id, user.sessionId)),
      );
    return { success: true };
  });
}
