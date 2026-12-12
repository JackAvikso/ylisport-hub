import { and, asc, eq, inArray } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { publications } from "@/db/schema";

export async function getPublicationRevision(eventId: string) {
  const rows = await getDatabase()
    .select({
      id: publications.id,
      version: publications.version,
      state: publications.state,
      publishedAt: publications.publishedAt,
    })
    .from(publications)
    .where(
      and(
        eq(publications.eventId, eventId),
        inArray(publications.state, ["preliminary", "final"]),
      ),
    )
    .orderBy(asc(publications.id));

  return rows
    .map(
      ({ id, version, state, publishedAt }) =>
        `${id}:${version}:${state}:${publishedAt?.getTime() ?? 0}`,
    )
    .join("|");
}
