"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireEventAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { auditLogs, institutions, participants } from "@/db/schema";
import { importParticipants, recomputeParticipantErrors } from "@/participants/service";

export type ImportState = {
  error?: string;
  summary?: { imported: number; valid: number; invalid: number; issues: string[] };
};

export async function importParticipantsAction(_previous: ImportState, formData: FormData): Promise<ImportState> {
  const eventId = String(formData.get("eventId") ?? "");
  const access = await requireEventAdmin(eventId);
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Vali Exceli fail." };
  if (file.size > 10 * 1024 * 1024) return { error: "Fail võib olla kuni 10 MB." };
  if (!file.name.toLocaleLowerCase("et-EE").endsWith(".xlsx")) return { error: "Kasuta .xlsx-vormingus Exceli faili." };

  try {
    const result = await importParticipants({ eventId, actorUserId: access.user.id, file: await file.arrayBuffer() });
    if (result.headerErrors.length > 0) return { error: result.headerErrors.join(" ") };
    revalidatePath(`/haldus/uritused/${eventId}/osalejad`);
    return {
      summary: {
        imported: result.imported,
        valid: result.valid,
        invalid: result.invalid,
        issues: result.rowErrors.slice(0, 20).map((row) => `Rida ${row.rowNumber}: ${row.errors.join(", ")}`),
      },
    };
  } catch {
    return { error: "Faili ei saanud lugeda. Kontrolli, et tegemist on korrektse .xlsx-failiga." };
  }
}

export type UpdateParticipantState = { error?: string; success?: string };

export async function updateParticipantAction(_previous: UpdateParticipantState, formData: FormData): Promise<UpdateParticipantState> {
  const eventId = String(formData.get("eventId") ?? "");
  const participantId = String(formData.get("participantId") ?? "");
  const access = await requireEventAdmin(eventId);
  const externalId = String(formData.get("externalId") ?? "").trim() || null;
  const fullName = String(formData.get("fullName") ?? "").trim() || null;
  const sexValue = String(formData.get("sex") ?? "");
  const sex = sexValue === "M" || sexValue === "N" ? sexValue : null;
  const institutionId = String(formData.get("institutionId") ?? "") || null;
  const comment = String(formData.get("comment") ?? "").trim() || null;

  if (institutionId) {
    const [school] = await getDatabase().select({ id: institutions.id }).from(institutions).where(and(eq(institutions.id, institutionId), eq(institutions.eventId, eventId))).limit(1);
    if (!school) return { error: "Valitud kõrgkool ei kuulu sellele üritusele." };
  }

  const db = getDatabase();
  const [previous] = await db.select().from(participants).where(and(eq(participants.id, participantId), eq(participants.eventId, eventId))).limit(1);
  if (!previous) return { error: "Osalejat ei leitud." };

  await db.transaction(async (tx) => {
    await tx.update(participants).set({ externalId, fullName, sex, institutionId, comment, updatedAt: new Date() }).where(eq(participants.id, participantId));
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "participant.updated",
      entityType: "participant",
      entityId: participantId,
      previousValue: { externalId: previous.externalId, fullName: previous.fullName, sex: previous.sex, institutionId: previous.institutionId, comment: previous.comment },
      nextValue: { externalId, fullName, sex, institutionId, comment },
    });
  });
  await recomputeParticipantErrors(eventId);
  revalidatePath(`/haldus/uritused/${eventId}/osalejad`);
  return { success: "Osaleja andmed salvestati." };
}
