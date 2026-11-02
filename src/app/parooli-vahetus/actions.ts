"use server";

import { and, eq, ne } from "drizzle-orm";
import { redirect } from "next/navigation";
import { hashPassword } from "@/auth/password";
import { requireCurrentUser } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { passwordTokens, sessions, users } from "@/db/schema";

export type PasswordChangeState = { error?: string };

export async function changePasswordAction(
  _previous: PasswordChangeState,
  formData: FormData,
): Promise<PasswordChangeState> {
  const user = await requireCurrentUser();
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");

  if (password !== confirmation) return { error: "Paroolid ei ühti." };

  let passwordHash: string;
  try {
    passwordHash = await hashPassword(password);
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Parooli ei saanud muuta.",
    };
  }

  await getDatabase().transaction(async (tx) => {
    await tx
      .update(users)
      .set({ passwordHash, mustChangePassword: false, updatedAt: new Date() })
      .where(eq(users.id, user.id));
    await tx.delete(passwordTokens).where(eq(passwordTokens.userId, user.id));
    await tx
      .delete(sessions)
      .where(
        and(eq(sessions.userId, user.id), ne(sessions.id, user.sessionId)),
      );
  });

  redirect("/haldus");
}
