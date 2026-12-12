import { and, eq, ne } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { events } from "@/db/schema";
import { getPublicationRevision } from "@/reports/publication-revision";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store, max-age=0" };

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const [event] = await getDatabase()
    .select({ id: events.id })
    .from(events)
    .where(and(eq(events.publicSlug, slug), ne(events.status, "draft")))
    .limit(1);

  if (!event) return new Response(null, { status: 404, headers });

  const revision = await getPublicationRevision(event.id);
  const etag = `"${revision}"`;
  const responseHeaders = { ...headers, ETag: etag };
  if (request.headers.get("if-none-match") === etag) {
    return new Response(null, { status: 304, headers: responseHeaders });
  }

  return Response.json({ revision }, { headers: responseHeaders });
}
