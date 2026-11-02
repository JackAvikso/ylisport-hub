import { eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { events } from "@/db/schema";
import { getEligibleOrganizerSports } from "@/registration/organizer-links";
import {
  getIndividualRegistrations,
  getTeamRegistrations,
} from "@/registration/share-service";
import {
  createSharedRegistrationsFile,
  registrationExportData,
} from "@/exports/shared-registrations-export";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ sportId: string; format: string }> },
) {
  const { sportId, format } = await params;
  if (!["xlsx", "docx", "pdf"].includes(format))
    return new Response("Vigane vorming", { status: 400 });
  const sport = (await getEligibleOrganizerSports()).find(
    (s) => s.id === sportId,
  );
  if (!sport) return new Response("Nimekirja ei leitud", { status: 404 });
  const [event] = await getDatabase()
    .select({ name: events.name })
    .from(events)
    .where(eq(events.id, sport.eventId));
  if (!event) return new Response("Üritust ei leitud", { status: 404 });
  const data = registrationExportData(
    event.name,
    sport.name,
    sport.form,
    sport.form === "team" ? await getTeamRegistrations(sportId) : [],
    sport.form === "individual"
      ? await getIndividualRegistrations(sportId)
      : [],
  );
  const file = await createSharedRegistrationsFile(
    data,
    format as "pdf" | "xlsx" | "docx",
  );
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type":
        format === "pdf"
          ? "application/pdf"
          : format === "xlsx"
            ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="registreeringud.${format}"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
