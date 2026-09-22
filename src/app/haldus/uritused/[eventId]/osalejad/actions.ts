"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEventAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  events,
  institutions,
  institutionMvpSelections,
  participants,
} from "@/db/schema";
import {
  deleteParticipantWithImpact,
  ParticipantLockedError,
  updateParticipantWithImpact,
} from "@/participants/impact-service";
import { importParticipants } from "@/participants/service";

export type ImportState = {
  error?: string;
  summary?: {
    imported: number;
    valid: number;
    invalid: number;
    issues: string[];
  };
};

async function eventFinished(eventId: string): Promise<boolean> {
  const [event] = await getDatabase()
    .select({ status: events.status })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  return !event || event.status === "finished";
}

export async function importParticipantsAction(
  _previous: ImportState,
  formData: FormData,
): Promise<ImportState> {
  const eventId = String(formData.get("eventId") ?? "");
  const access = await requireEventAdmin(eventId);
  if (await eventFinished(eventId))
    return { error: "Lõpetatud ürituse osalejaid ei saa muuta." };
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0)
    return { error: "Vali Exceli fail." };
  if (file.size > 10 * 1024 * 1024)
    return { error: "Fail võib olla kuni 10 MB." };
  if (!file.name.toLocaleLowerCase("et-EE").endsWith(".xlsx"))
    return { error: "Kasuta .xlsx-vormingus Exceli faili." };

  try {
    const result = await importParticipants({
      eventId,
      actorUserId: access.user.id,
      file: await file.arrayBuffer(),
    });
    if (result.headerErrors.length > 0)
      return { error: result.headerErrors.join(" ") };
    revalidatePath(`/haldus/uritused/${eventId}/osalejad`);
    return {
      summary: {
        imported: result.imported,
        valid: result.valid,
        invalid: result.invalid,
        issues: result.rowErrors
          .slice(0, 20)
          .map((row) => `Rida ${row.rowNumber}: ${row.errors.join(", ")}`),
      },
    };
  } catch {
    return {
      error:
        "Faili ei saanud lugeda. Kontrolli, et tegemist on korrektse .xlsx-failiga.",
    };
  }
}

export type UpdateParticipantState = { error?: string; success?: string };

export async function updateParticipantAction(
  _previous: UpdateParticipantState,
  formData: FormData,
): Promise<UpdateParticipantState> {
  const eventId = String(formData.get("eventId") ?? "");
  const participantId = String(formData.get("participantId") ?? "");
  const access = await requireEventAdmin(eventId);
  if (await eventFinished(eventId))
    return { error: "Lõpetatud ürituse osalejaid ei saa muuta." };
  const externalId = String(formData.get("externalId") ?? "").trim() || null;
  const fullName = String(formData.get("fullName") ?? "").trim() || null;
  const sexValue = String(formData.get("sex") ?? "");
  const sex = sexValue === "M" || sexValue === "N" ? sexValue : null;
  const institutionId = String(formData.get("institutionId") ?? "") || null;
  const comment = String(formData.get("comment") ?? "").trim() || null;

  const [lockedMvp] = await getDatabase()
    .select({
      lockedAt: events.representativeAwardsLockedAt,
      institutionId: participants.institutionId,
    })
    .from(institutionMvpSelections)
    .innerJoin(events, eq(events.id, institutionMvpSelections.eventId))
    .innerJoin(
      participants,
      eq(participants.id, institutionMvpSelections.participantId),
    )
    .where(
      and(
        eq(institutionMvpSelections.eventId, eventId),
        eq(institutionMvpSelections.participantId, participantId),
      ),
    )
    .limit(1);
  if (lockedMvp?.lockedAt && institutionId !== lockedMvp.institutionId)
    return {
      error:
        "Lukustatud väärtuslikema osaleja kõrgkooli ei saa pärast ürituse lõpetamist muuta.",
    };

  if (institutionId) {
    const [school] = await getDatabase()
      .select({ id: institutions.id })
      .from(institutions)
      .where(
        and(
          eq(institutions.id, institutionId),
          eq(institutions.eventId, eventId),
        ),
      )
      .limit(1);
    if (!school)
      return { error: "Valitud kõrgkool ei kuulu sellele üritusele." };
  }

  try {
    await updateParticipantWithImpact({
      eventId,
      participantId,
      actorUserId: access.user.id,
      externalId,
      fullName,
      sex,
      institutionId,
      comment,
    });
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Osalejat ei saanud muuta.",
    };
  }
  revalidatePath(`/haldus/uritused/${eventId}/osalejad`);
  return { success: "Osaleja andmed salvestati." };
}

export type DeleteParticipantState = { error?: string };

export async function deleteParticipantAction(
  _previous: DeleteParticipantState,
  formData: FormData,
): Promise<DeleteParticipantState> {
  const eventId = String(formData.get("eventId") ?? "");
  const participantId = String(formData.get("participantId") ?? "");
  const expected = String(formData.get("expectedConfirmation") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  const access = await requireEventAdmin(eventId);
  if (await eventFinished(eventId))
    return { error: "Lõpetatud ürituse osalejaid ei saa muuta." };
  if (!expected || confirmation !== expected)
    return { error: "Kinnitustekst ei ühti." };
  const [lockedSelection] = await getDatabase()
    .select({ participantId: institutionMvpSelections.participantId })
    .from(institutionMvpSelections)
    .innerJoin(events, eq(events.id, institutionMvpSelections.eventId))
    .where(
      and(
        eq(institutionMvpSelections.eventId, eventId),
        eq(institutionMvpSelections.participantId, participantId),
      ),
    )
    .limit(1);
  const [event] = await getDatabase()
    .select({ lockedAt: events.representativeAwardsLockedAt })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (lockedSelection && event?.lockedAt)
    return {
      error:
        "Osaleja on lukustatud väärtuslikema osaleja valik. Teda ei saa kustutada.",
    };

  try {
    await deleteParticipantWithImpact({
      eventId,
      participantId,
      actorUserId: access.user.id,
    });
  } catch (error) {
    if (error instanceof ParticipantLockedError)
      return { error: error.message };
    return {
      error:
        error instanceof Error
          ? error.message
          : "Osalejat ei saanud kustutada.",
    };
  }
  redirect(`/haldus/uritused/${eventId}/osalejad`);
}
