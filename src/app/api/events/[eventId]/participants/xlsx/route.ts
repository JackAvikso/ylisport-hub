import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { events, institutions, participants } from "@/db/schema";
import { createInstitutionParticipantsXlsx } from "@/exports/participant-export";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params;
  await requireEventStaffAccess(eventId);
  const db = getDatabase();
  const [[event], rows] = await Promise.all([
    db
      .select({ name: events.name })
      .from(events)
      .where(eq(events.id, eventId))
      .limit(1),
    db
      .select({
        externalId: participants.externalId,
        fullName: participants.fullName,
        sex: participants.sex,
        comment: participants.comment,
        institutionName: institutions.name,
        hasImportError: participants.hasImportError,
        importErrors: participants.importErrors,
      })
      .from(participants)
      .leftJoin(institutions, eq(institutions.id, participants.institutionId))
      .where(eq(participants.eventId, eventId))
      .orderBy(
        asc(institutions.name),
        asc(participants.fullName),
        asc(participants.externalId),
      ),
  ]);
  if (!event) notFound();
  const file = await createInstitutionParticipantsXlsx({
    eventName: event.name,
    institutionName: "Kõik ürituse osalejad",
    participants: rows,
  });
  return new Response(file, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="urituse-osalejad.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
