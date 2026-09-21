import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { events, sports } from "@/db/schema";
import { createSportPdf } from "@/exports/sport-export";
import { getSportResultData } from "@/results/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string; sportId: string }> },
) {
  const { eventId, sportId } = await params;
  const access = await requireEventAccess(eventId);
  if (access.role === "representative") notFound();
  const db = getDatabase();
  const [[event], [sport]] = await Promise.all([
    db.select().from(events).where(eq(events.id, eventId)).limit(1),
    db
      .select()
      .from(sports)
      .where(
        and(
          eq(sports.id, sportId),
          eq(sports.eventId, eventId),
          eq(sports.resultLifecycle, "final"),
        ),
      )
      .limit(1),
  ]);
  if (!event || !sport) notFound();
  const data = await getSportResultData(eventId, sportId);
  if (!data) notFound();
  const file = await createSportPdf(data, event, "Lõplikud tulemused");
  return new Response(file, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${sport.normalizedName.replaceAll(" ", "-")}-loplik.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
