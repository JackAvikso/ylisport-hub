import { and, asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  events,
  institutions,
  participants,
  representativeAssignments,
} from "@/db/schema";
import { createInstitutionParticipantsXlsx } from "@/exports/participant-export";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params;
  const access = await requireEventAccess(eventId);
  if (access.role === "entrant")
    return new Response("Ligipääs keelatud.", { status: 403 });
  const requestedInstitutionId = new URL(request.url).searchParams.get(
    "institutionId",
  );
  const db = getDatabase();
  const institutionId =
    access.role === "representative"
      ? (
          await db
            .select({ institutionId: representativeAssignments.institutionId })
            .from(representativeAssignments)
            .where(
              and(
                eq(representativeAssignments.eventId, eventId),
                eq(representativeAssignments.userId, access.user.id),
              ),
            )
            .limit(1)
        )[0]?.institutionId
      : requestedInstitutionId;
  if (!institutionId) notFound();
  const [[event], [institution], participantRows] = await Promise.all([
    db
      .select({ name: events.name })
      .from(events)
      .where(eq(events.id, eventId))
      .limit(1),
    db
      .select({ name: institutions.name })
      .from(institutions)
      .where(
        and(
          eq(institutions.id, institutionId),
          eq(institutions.eventId, eventId),
        ),
      )
      .limit(1),
    db
      .select({
        externalId: participants.externalId,
        fullName: participants.fullName,
        sex: participants.sex,
        comment: participants.comment,
        hasImportError: participants.hasImportError,
        importErrors: participants.importErrors,
      })
      .from(participants)
      .where(
        and(
          eq(participants.eventId, eventId),
          eq(participants.institutionId, institutionId),
        ),
      )
      .orderBy(asc(participants.externalId), asc(participants.fullName)),
  ]);
  if (!event || !institution) notFound();
  const file = await createInstitutionParticipantsXlsx({
    eventName: event.name,
    institutionName: institution.name,
    participants: participantRows,
  });
  return new Response(file, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="korgkooli-osalejad.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
