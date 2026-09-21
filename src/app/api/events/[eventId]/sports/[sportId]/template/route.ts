import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { sports } from "@/db/schema";
import { createSportTemplate } from "@/domain/sport-template";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string; sportId: string }> },
) {
  const { eventId, sportId } = await params;
  const access = await requireEventAccess(eventId);
  if (access.role === "representative") notFound();
  const [sport] = await getDatabase()
    .select()
    .from(sports)
    .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
    .limit(1);
  if (!sport) notFound();
  const file = await createSportTemplate(sport);
  const safeName =
    sport.name
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9-_]+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "spordiala";
  return new Response(file, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${safeName}-tulemused-naidis.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
