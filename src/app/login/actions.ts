"use server";

import { eq, or, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { verifyPassword } from "@/auth/password";
import {
  clearFailedLogins,
  isLoginBlocked,
  loginAttemptKey,
  recordFailedLogin,
} from "@/auth/login-rate-limit";
import { createSession, deleteCurrentSession } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { users } from "@/db/schema";

const loginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

export type LoginState = { error?: string };

export async function loginAction(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const input = loginSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
  });
  if (!input.success)
    return { error: "Sisesta kasutajanimi või e-post ja parool." };

  const username = input.data.username.toLowerCase();
  const requestHeaders = await headers();
  const remoteAddress =
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    requestHeaders.get("x-real-ip") ??
    "unknown";
  const attemptKey = loginAttemptKey(username, remoteAddress);
  if (await isLoginBlocked(attemptKey)) {
    return {
      error:
        "Liiga palju ebaõnnestunud katseid. Proovi 15 minuti pärast uuesti.",
    };
  }

  const [user] = await getDatabase()
    .select()
    .from(users)
    .where(
      or(
        eq(users.email, username),
        sql`lower(${users.username}) = ${username}`,
      ),
    )
    .limit(1);

  const valid =
    user?.status === "active" &&
    (await verifyPassword(user.passwordHash, input.data.password));
  if (!valid) {
    await recordFailedLogin(attemptKey);
    return { error: "Kasutajanimi, e-post või parool on vale." };
  }

  await clearFailedLogins(attemptKey);
  await createSession(user.id);
  redirect(user.mustChangePassword ? "/parooli-vahetus" : "/haldus");
}

export async function logoutAction(): Promise<void> {
  await deleteCurrentSession();
  redirect("/login");
}
