import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDatabase } from "@/db/client";
import { events, publications } from "@/db/schema";
import { createSportXlsx } from "@/exports/sport-export";
import { getSportResultData } from "@/results/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string; sportId: string }> },
) {
  const { slug, sportId } = await params;
  const db = getDatabase();
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.publicSlug, slug))
    .limit(1);
  if (!event || event.status === "draft") notFound();
  const [publication] = await db
    .select()
    .from(publications)
    .where(
      and(
        eq(publications.eventId, event.id),
        eq(publications.sportId, sportId),
        eq(publications.kind, "sport"),
      ),
    )
    .limit(1);
  if (!publication || publication.state === "hidden") notFound();
  const data = await getSportResultData(event.id, sportId);
  if (!data) notFound();
  const file = await createSportXlsx(data, event);
  return new Response(file, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="tulemused-${sportId}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
