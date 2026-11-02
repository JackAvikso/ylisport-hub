"use server";

import { deleteAccount, AccountDeletionError } from "@/auth/account-deletion";
import { eq, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import {
  allowPasswordRequest,
  issuePasswordLink,
} from "@/auth/password-recovery";
import { localMailEnabled } from "@/auth/mail";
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
export async function resetPasswordAction(
  _previous: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const actor = await requireSystemAdmin();
  const userId = String(formData.get("userId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return { error: "Vigane kasutaja." };
  if (!(await allowPasswordRequest("admin-send:" + userId, 5)))
    return { error: "Liiga palju saatmisi. Proovi 15 minuti pärast uuesti." };
  const [user] = await getDatabase()
    .select()
    .from(users)
    .where(eq(users.id, userId));
  if (!user?.email) return { error: "Lisa kõigepealt kasutaja e-post." };
  if (user.status !== "active") return { error: "Konto on blokeeritud." };
  try {
    await issuePasswordLink(userId, user.mustChangePassword);
  } catch {
    return {
      error: "Kirja saatmine ebaõnnestus. Kontrolli meiliserveri seadistust.",
    };
  }
  await getDatabase().insert(auditLogs).values({
    actorUserId: actor.id,
    action: "user.password_link_sent",
    entityType: "user",
    entityId: userId,
  });
  return {
    success: localMailEnabled()
      ? "Kiri on kohalikus testpostkastis."
      : "Link on e-postiga saadetud.",
  };
}
export async function updateUserEmailAction(
  _previous: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const actor = await requireSystemAdmin();
  const userId = String(formData.get("userId") ?? "");
  const parsed = updateUserSchema.safeParse({
    displayName: formData.get("displayName"),
    email: formData.get("email"),
  });
  if (!parsed.success || !/^[0-9a-f-]{36}$/i.test(userId))
    return {
      error: parsed.success
        ? "Vigane kasutaja."
        : parsed.error.issues[0]?.message,
    };
  try {
    await getDatabase().transaction(async (tx) => {
      const [target] = await tx
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .for("update");
      if (!target) throw new Error("Missing user");
      const changed = target.email !== parsed.data.email;
      await tx
        .update(users)
        .set({
          email: parsed.data.email,
          displayName: parsed.data.displayName,
          updatedAt: new Date(),
          ...(changed ? { emailVerifiedAt: null } : {}),
        })
        .where(eq(users.id, userId));
      if (changed) {
        await tx
          .delete(passwordTokens)
          .where(eq(passwordTokens.userId, userId));
        await tx.delete(sessions).where(eq(sessions.userId, userId));
      }
      await tx.insert(auditLogs).values({
        actorUserId: actor.id,
        action: "user.email_updated",
        entityType: "user",
        entityId: userId,
        previousValue: { email: target.email },
        nextValue: { email: parsed.data.email },
      });
    });
  } catch {
    return {
      error: "Salvestamine ebaõnnestus. See e-post võib olla juba kasutusel.",
    };
  }
  revalidatePath("/haldus/kasutajad");
  return {
    success:
      "Andmed salvestatud. E-posti muutmisel lõppesid varasemad seansid. Vajadusel saada taastamislink.",
  };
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
      email: String(formData.get("email") ?? "") || null,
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
