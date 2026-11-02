import { and, asc, eq, ne, sql } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import {
  entries,
  entryMembers,
  events,
  institutions,
  participants,
  publications,
  results,
  sports,
} from "@/db/schema";
import { canSearchParticipant } from "@/participants/search";
import { participantSearchCondition } from "@/participants/search-sql";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (
    !canSearchParticipant(query) ||
    /^\d+$/.test(query) ||
    query.length > 100
  ) {
    return Response.json({ suggestions: [] });
  }

  const db = getDatabase();
  const [event] = await db
    .select({ id: events.id, status: events.status })
    .from(events)
    .where(eq(events.publicSlug, slug))
    .limit(1);
  if (!event || event.status === "draft")
    return Response.json({ suggestions: [] }, { status: 404 });

  const matchRank =
    sql<number>`case when ${participants.externalId} = ${query} then 0 else 1 end`.as(
      "match_rank",
    );
  const rows = await db
    .selectDistinct({
      matchRank,
      id: participants.id,
      externalId: participants.externalId,
      fullName: participants.fullName,
      institutionName: institutions.name,
    })
    .from(participants)
    .leftJoin(institutions, eq(institutions.id, participants.institutionId))
    .innerJoin(entryMembers, eq(entryMembers.participantId, participants.id))
    .innerJoin(entries, eq(entries.id, entryMembers.entryId))
    .innerJoin(results, eq(results.entryId, entries.id))
    .innerJoin(sports, eq(sports.id, entries.sportId))
    .innerJoin(
      publications,
      and(
        eq(publications.sportId, sports.id),
        eq(publications.kind, "sport"),
        ne(publications.state, "hidden"),
      ),
    )
    .where(
      and(
        eq(participants.eventId, event.id),
        participantSearchCondition(query),
      ),
    )
    .orderBy(
      asc(matchRank),
      ...(/^\d+$/.test(query)
        ? [asc(participants.externalId), asc(participants.fullName)]
        : [asc(participants.fullName), asc(participants.externalId)]),
    )
    .limit(8);
  const suggestions = rows.map((row) => ({
    id: row.id,
    externalId: row.externalId,
    fullName: row.fullName,
    institutionName: row.institutionName,
  }));

  return Response.json(
    { suggestions },
    { headers: { "Cache-Control": "no-store" } },
  );
}
