"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { verifyPassword } from "@/auth/password";
import { createSession, deleteCurrentSession } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { users } from "@/db/schema";

const loginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

export type LoginState = { error?: string };

export async function loginAction(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const input = loginSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
  });
  if (!input.success) return { error: "Sisesta kasutajanimi ja parool." };

  const [user] = await getDatabase()
    .select()
    .from(users)
    .where(eq(users.username, input.data.username.toLowerCase()))
    .limit(1);

  const valid = user?.status === "active" && (await verifyPassword(user.passwordHash, input.data.password));
  if (!valid) return { error: "Kasutajanimi või parool on vale." };

  await createSession(user.id);
  redirect(user.mustChangePassword ? "/parooli-vahetus" : "/haldus");
}

export async function logoutAction(): Promise<void> {
  await deleteCurrentSession();
  redirect("/login");
}
