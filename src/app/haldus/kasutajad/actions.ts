"use server";

import { eq } from "drizzle-orm";
import { hashPassword } from "@/auth/password";
import { requireSystemAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { auditLogs, sessions, users } from "@/db/schema";
import { createUserSchema } from "@/domain/user";
import { revalidatePath } from "next/cache";

export type CreateUserState = { error?: string; success?: string };

export async function createUserAction(
  _previous: CreateUserState,
  formData: FormData,
): Promise<CreateUserState> {
  const actor = await requireSystemAdmin();
  const parsed = createUserSchema.safeParse({
    username: formData.get("username"),
    temporaryPassword: formData.get("temporaryPassword"),
  });
  if (!parsed.success)
    return {
      error: parsed.error.issues[0]?.message ?? "Kontrolli sisestatud andmeid.",
    };

  try {
    const [created] = await getDatabase()
      .insert(users)
      .values({
        username: parsed.data.username,
        passwordHash: await hashPassword(parsed.data.temporaryPassword),
        mustChangePassword: true,
      })
      .returning({ id: users.id });
    await getDatabase()
      .insert(auditLogs)
      .values({
        actorUserId: actor.id,
        action: "user.created",
        entityType: "user",
        entityId: created.id,
        nextValue: { username: parsed.data.username },
      });
  } catch {
    return { error: "Selle kasutajanimega konto on juba olemas." };
  }

  revalidatePath("/haldus/kasutajad");
  return { success: `Kasutaja ${parsed.data.username} loodi.` };
}

export async function setUserBlockedAction(formData: FormData): Promise<void> {
  const actor = await requireSystemAdmin();
  const userId = String(formData.get("userId") ?? "");
  const blocked = String(formData.get("blocked") ?? "") === "true";
  if (!userId || userId === actor.id) return;

  const db = getDatabase();
  const [target] = await db
    .select({ username: users.username, status: users.status })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!target) return;
  const nextStatus = blocked ? "blocked" : "active";

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ status: nextStatus, updatedAt: new Date() })
      .where(eq(users.id, userId));
    if (blocked) await tx.delete(sessions).where(eq(sessions.userId, userId));
    await tx.insert(auditLogs).values({
      actorUserId: actor.id,
      action: blocked ? "user.blocked" : "user.unblocked",
      entityType: "user",
      entityId: userId,
      previousValue: { status: target.status },
      nextValue: { status: nextStatus },
      metadata: { username: target.username },
    });
  });
  revalidatePath("/haldus/kasutajad");
}

export type ResetPasswordState = { error?: string; success?: string };

export async function resetPasswordAction(
  _previous: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const actor = await requireSystemAdmin();
  const userId = String(formData.get("userId") ?? "");
  const temporaryPassword = String(formData.get("temporaryPassword") ?? "");
  if (!userId) return { error: "Kasutaja puudub." };

  let passwordHash: string;
  try {
    passwordHash = await hashPassword(temporaryPassword);
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Parooli ei saanud lähtestada.",
    };
  }

  const db = getDatabase();
  const [target] = await db
    .select({ username: users.username })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!target) return { error: "Kasutajat ei leitud." };

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ passwordHash, mustChangePassword: true, updatedAt: new Date() })
      .where(eq(users.id, userId));
    await tx.delete(sessions).where(eq(sessions.userId, userId));
    await tx.insert(auditLogs).values({
      actorUserId: actor.id,
      action: "user.password_reset",
      entityType: "user",
      entityId: userId,
      metadata: { username: target.username },
    });
  });
  revalidatePath("/haldus/kasutajad");
  return { success: `Kasutaja ${target.username} ajutine parool on määratud.` };
}
