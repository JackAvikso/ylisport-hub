import { eq } from "drizzle-orm";
import { requireEventAdminView } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { events } from "@/db/schema";
import { getEligibleOrganizerSports } from "@/registration/organizer-links";
import {
  getTeamRegistrations,
  getIndividualRegistrations,
} from "@/registration/share-service";
import {
  registrationExportData,
  combineRegistrationExports,
  createSharedRegistrationsFile,
} from "@/exports/shared-registrations-export";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string; format: string }> },
) {
  const { eventId, format } = await params;
  await requireEventAdminView(eventId);
  if (!["pdf", "xlsx", "docx"].includes(format))
    return new Response("Vigane vorming", { status: 400 });
  const [event] = await getDatabase()
    .select({ name: events.name })
    .from(events)
    .where(eq(events.id, eventId));
  if (!event) return new Response("Üritust ei leitud", { status: 404 });
  const url = new URL(request.url);
  const available = (await getEligibleOrganizerSports()).filter(
    (s) => s.eventId === eventId,
  );
  const selected = new Set(
    url.searchParams.get("items")?.split(",").filter(Boolean) ??
      available.map((s) => s.id),
  );
  if (
    !selected.size ||
    [...selected].some((id) => !available.some((s) => s.id === id))
  )
    return new Response("Vigane alade valik", { status: 400 });
  const sections = await Promise.all(
    available
      .filter((s) => selected.has(s.id))
      .map(async (sport) => ({
        sportName: sport.name,
        data: registrationExportData(
          event.name,
          sport.name,
          sport.form,
          sport.form === "team" ? await getTeamRegistrations(sport.id) : [],
          sport.form === "individual"
            ? await getIndividualRegistrations(sport.id)
            : [],
        ),
      })),
  );
  const data = combineRegistrationExports(event.name, sections);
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
      "Content-Disposition": `attachment; filename="eelregistreeringud.${format}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
