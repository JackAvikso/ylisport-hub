"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireEventAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  auditLogs,
  events,
  institutionMvpSelections,
  participants,
  representativeAssignments,
} from "@/db/schema";

export type MvpSelectionState = { error?: string; success?: string };

export async function saveMvpSelectionAction(
  _previous: MvpSelectionState,
  formData: FormData,
): Promise<MvpSelectionState> {
  const eventId = String(formData.get("eventId") ?? "");
  const participantId = String(formData.get("participantId") ?? "");
  const access = await requireEventAccess(eventId);
  if (access.role !== "representative")
    return { error: "Väärtuslikema osaleja valib kõrgkooli esindaja." };
  const db = getDatabase();
  const [[event], [assignment]] = await Promise.all([
    db
      .select({
        allowValuableParticipant: events.allowValuableParticipant,
        status: events.status,
        lockedAt: events.representativeAwardsLockedAt,
      })
      .from(events)
      .where(eq(events.id, eventId))
      .limit(1),
    db
      .select({ institutionId: representativeAssignments.institutionId })
      .from(representativeAssignments)
      .where(
        and(
          eq(representativeAssignments.eventId, eventId),
          eq(representativeAssignments.userId, access.user.id),
        ),
      )
      .limit(1),
  ]);
  if (!event || !assignment) return { error: "Kõrgkooli määrang puudub." };
  if (!event.allowValuableParticipant)
    return { error: "Üritusel ei ole lubatud väärtusliku valimine" };
  if (event.status === "finished" || event.lockedAt)
    return { error: "Väärtuslikema osaleja valik on lukustatud." };

  if (!participantId) {
    await db
      .delete(institutionMvpSelections)
      .where(
        and(
          eq(institutionMvpSelections.eventId, eventId),
          eq(institutionMvpSelections.institutionId, assignment.institutionId),
        ),
      );
    revalidatePath(`/haldus/uritused/${eventId}/vaartuslik-osaleja`);
    revalidatePath(`/haldus/uritused/${eventId}`);
    return { success: "Osaleja eemaldatud" };
  }

  const [participant] = await db
    .select({ id: participants.id })
    .from(participants)
    .where(
      and(
        eq(participants.id, participantId),
        eq(participants.eventId, eventId),
        eq(participants.institutionId, assignment.institutionId),
        eq(participants.hasImportError, false),
      ),
    )
    .limit(1);
  if (!participant)
    return { error: "Valida saab ainult enda kõrgkooli korrektse osaleja." };

  await db.transaction(async (tx) => {
    await tx
      .insert(institutionMvpSelections)
      .values({
        eventId,
        institutionId: assignment.institutionId,
        participantId,
        selectedByUserId: access.user.id,
      })
      .onConflictDoUpdate({
        target: [
          institutionMvpSelections.eventId,
          institutionMvpSelections.institutionId,
        ],
        set: {
          participantId,
          selectedByUserId: access.user.id,
          updatedAt: new Date(),
        },
      });
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "representative.mvp_selected",
      entityType: "participant",
      entityId: participantId,
      metadata: { institutionId: assignment.institutionId },
    });
  });
  revalidatePath(`/haldus/uritused/${eventId}/vaartuslik-osaleja`);
  revalidatePath(`/haldus/uritused/${eventId}`);
  return { success: "Osaleja lisatud" };
}
