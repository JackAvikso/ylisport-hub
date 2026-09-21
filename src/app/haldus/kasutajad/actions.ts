"use server";

import { hashPassword } from "@/auth/password";
import { requireSystemAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { users } from "@/db/schema";
import { createUserSchema } from "@/domain/user";
import { revalidatePath } from "next/cache";

export type CreateUserState = { error?: string; success?: string };

export async function createUserAction(_previous: CreateUserState, formData: FormData): Promise<CreateUserState> {
  await requireSystemAdmin();
  const parsed = createUserSchema.safeParse({
    username: formData.get("username"),
    temporaryPassword: formData.get("temporaryPassword"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Kontrolli sisestatud andmeid." };

  try {
    await getDatabase().insert(users).values({
      username: parsed.data.username,
      passwordHash: await hashPassword(parsed.data.temporaryPassword),
      mustChangePassword: true,
    });
  } catch {
    return { error: "Selle kasutajanimega konto on juba olemas." };
  }

  revalidatePath("/haldus/kasutajad");
  return { success: `Kasutaja ${parsed.data.username} loodi.` };
}

