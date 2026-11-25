"use server";

import { deleteAccount, AccountDeletionError } from "@/auth/account-deletion";
import { eq, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { AdminPasswordError, setAccountPassword } from "@/auth/admin-password";
import { hashPassword } from "@/auth/password";
import { requireSystemAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { auditLogs, passwordTokens, sessions, users } from "@/db/schema";
import { createUserSchema, updateUserSchema } from "@/domain/user";
import { revalidatePath } from "next/cache";

export type CreateUserState = {
  error?: string;
  success?: string;
  initialPassword?: string;
};

export async function createUserAction(
  _previous: CreateUserState,
  formData: FormData,
): Promise<CreateUserState> {
  const actor = await requireSystemAdmin();
  const parsed = createUserSchema.safeParse({
    username: formData.get("username"),
    displayName: formData.get("displayName"),
  });
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Kontrolli andmeid." };
  const initialPassword = randomBytes(18).toString("base64url");
  try {
    await getDatabase().transaction(async (tx) => {
      const [created] = await tx
        .insert(users)
        .values({
          username: parsed.data.username,
          displayName: parsed.data.displayName,
          passwordHash: await hashPassword(initialPassword),
          mustChangePassword: true,
        })
        .returning({ id: users.id });
      await tx.insert(auditLogs).values({
        actorUserId: actor.id,
        action: "user.created",
        entityType: "user",
        entityId: created.id,
        nextValue: {
          username: parsed.data.username,
          displayName: parsed.data.displayName,
        },
      });
    });
  } catch {
    return {
      error:
        "Konto loomine ebaõnnestus. Kontrolli, kas kasutajanimi on juba olemas.",
    };
  }
  revalidatePath("/haldus/kasutajad");
  return {
    success:
      "Konto loodi. Anna algparool kasutajale turvaliselt üle. Esimesel sisselogimisel tuleb see vahetada.",
    initialPassword,
  };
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
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended('system-account-lifecycle', 0))`,
    );
    const [liveActor] = await tx
      .select()
      .from(users)
      .where(eq(users.id, actor.id));
    if (!liveActor?.isSystemAdmin || liveActor.status !== "active") return;
    await tx
      .update(users)
      .set({ status: nextStatus, updatedAt: new Date() })
      .where(eq(users.id, userId));
    if (blocked) {
      await tx.delete(sessions).where(eq(sessions.userId, userId));
      await tx.delete(passwordTokens).where(eq(passwordTokens.userId, userId));
    }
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
export async function setUserPasswordAction(
  _previous: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const actor = await requireSystemAdmin();
  const userId = String(formData.get("userId") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return { error: "Vigane kasutaja." };
  if (password !== String(formData.get("confirmation") ?? ""))
    return { error: "Paroolid ei ühti." };
  try {
    const result = await setAccountPassword({
      actorId: actor.id,
      actorSessionId: actor.sessionId,
      userId,
      password,
    });
    revalidatePath("/haldus/kasutajad");
    return {
      success: result.mustChangePassword
        ? "Uus ajutine parool on määratud. Anna see kasutajale turvaliselt üle. Järgmisel sisselogimisel tuleb parool vahetada."
        : "Sinu parool on muudetud.",
    };
  } catch (error) {
    return {
      error:
        error instanceof AdminPasswordError
          ? error.message
          : "Parooli muutmine ebaõnnestus. Proovi uuesti.",
    };
  }
}

export async function updateUserAction(
  _previous: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const actor = await requireSystemAdmin();
  const userId = String(formData.get("userId") ?? "");
  const parsed = updateUserSchema.safeParse({
    displayName: formData.get("displayName"),
  });
  if (!parsed.success || !/^[0-9a-f-]{36}$/i.test(userId))
    return { error: "Kontrolli kasutaja nime." };
  await getDatabase().transaction(async (tx) => {
    const [target] = await tx
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .for("update");
    if (!target) return;
    await tx
      .update(users)
      .set({ displayName: parsed.data.displayName, updatedAt: new Date() })
      .where(eq(users.id, userId));
    await tx
      .insert(auditLogs)
      .values({
        actorUserId: actor.id,
        action: "user.updated",
        entityType: "user",
        entityId: userId,
        previousValue: { displayName: target.displayName },
        nextValue: { displayName: parsed.data.displayName },
      });
  });
  revalidatePath("/haldus/kasutajad");
  return { success: "Nimi salvestatud." };
}

export async function deleteUserAction(
  _previous: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const actor = await requireSystemAdmin();
  const userId = String(formData.get("userId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(userId) || formData.get("confirmed") !== "on")
    return { error: "Kinnita konto kustutamine." };
  try {
    await deleteAccount({
      actorId: actor.id,
      userId,
      displayName: String(formData.get("displayName") ?? ""),
    });
  } catch (error) {
    return {
      error:
        error instanceof AccountDeletionError
          ? error.message
          : "Konto kustutamine ebaõnnestus. Proovi uuesti.",
    };
  }
  revalidatePath("/haldus", "layout");
  return { success: "Konto kustutatud." };
}
