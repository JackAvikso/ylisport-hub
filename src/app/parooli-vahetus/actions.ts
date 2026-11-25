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
  if (!user.mustChangePassword)
    return {
      error:
        "Oma parooli muutmiseks ava kasutajanime alt paroolivahetuse aken.",
    };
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

  const changed = await getDatabase().transaction(async (tx) => {
    const updated = await tx
      .update(users)
      .set({ passwordHash, mustChangePassword: false, updatedAt: new Date() })
      .where(and(eq(users.id, user.id), eq(users.mustChangePassword, true)))
      .returning({ id: users.id });
    if (!updated.length) return false;
    await tx.delete(passwordTokens).where(eq(passwordTokens.userId, user.id));
    await tx
      .delete(sessions)
      .where(
        and(eq(sessions.userId, user.id), ne(sessions.id, user.sessionId)),
      );
    return true;
  });

  if (!changed) return { error: "Parool on vahepeal muutunud. Proovi uuesti." };

  redirect("/haldus");
}
