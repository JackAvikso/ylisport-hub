import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireEventRegistrationView } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { events, representativeAssignments, sports } from "@/db/schema";
import { normalizePublicSlug } from "@/domain/event";
import { createTeamRegistrationsXlsx } from "@/exports/registration-export";
import { getTeamRegistrations } from "@/registration/share-service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string; sportId: string }> },
) {
  const { eventId, sportId } = await params;
  const access = await requireEventRegistrationView(eventId);
  const db = getDatabase();
  const [[event], [sport]] = await Promise.all([
    db
      .select({ name: events.name })
      .from(events)
      .where(eq(events.id, eventId))
      .limit(1),
    db
      .select({
        name: sports.name,
        form: sports.form,
        openToRepresentatives: sports.openToRepresentatives,
      })
      .from(sports)
      .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
      .limit(1),
  ]);
  if (!event || !sport || sport.form !== "team") notFound();
  if (access.role === "representative" && !sport.openToRepresentatives)
    notFound();
  const [assignment] =
    access.role === "representative"
      ? await db
          .select({ institutionId: representativeAssignments.institutionId })
          .from(representativeAssignments)
          .where(
            and(
              eq(representativeAssignments.eventId, eventId),
              eq(representativeAssignments.userId, access.user.id),
            ),
          )
          .limit(1)
      : [undefined];
  if (access.role === "representative" && !assignment) notFound();
  const file = await createTeamRegistrationsXlsx({
    eventName: event.name,
    sportName: sport.name,
    teams: await getTeamRegistrations(sportId, assignment?.institutionId),
  });
  return new Response(file, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${normalizePublicSlug(sport.name) || sportId.slice(0, 8)}-voistkonnad.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
