import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDatabase } from "@/db/client";
import { events, publications } from "@/db/schema";
import { createSportPdf } from "@/exports/sport-export";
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
        eq(publications.state, "final"),
      ),
    )
    .limit(1);
  if (!publication) notFound();
  const data = await getSportResultData(event.id, sportId);
  if (!data) notFound();
  const file = await createSportPdf(data, event, "Loplikud tulemused");
  return new Response(file, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="tulemused-${sportId}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
