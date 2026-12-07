import { and, count, countDistinct, eq, inArray } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import {
  entries,
  entryMembers,
  participants,
  publications,
  results,
  sports,
} from "@/db/schema";
import { visibleResultStatus } from "@/domain/result-workflow-status";

export async function getEventOverviewData(eventId: string) {
  const db = getDatabase();
  const [
    participantTotals,
    completedParticipations,
    eventSports,
    sportPublications,
    sportParticipantTotals,
  ] = await Promise.all([
    db
      .select({ total: count() })
      .from(participants)
      .where(eq(participants.eventId, eventId)),
    db
      .select({
        participantId: entryMembers.participantId,
        sportId: sports.id,
      })
      .from(entryMembers)
      .innerJoin(entries, eq(entries.id, entryMembers.entryId))
      .innerJoin(sports, eq(sports.id, entries.sportId))
      .innerJoin(participants, eq(participants.id, entryMembers.participantId))
      .innerJoin(results, eq(results.entryId, entries.id))
      .innerJoin(
        publications,
        and(
          eq(publications.sportId, sports.id),
          eq(publications.kind, "sport"),
        ),
      )
      .where(
        and(
          eq(sports.eventId, eventId),
          eq(participants.eventId, eventId),
          eq(publications.eventId, eventId),
          eq(entries.status, "registered"),
          inArray(results.status, ["valid", "dsq", "dns"]),
          inArray(publications.state, ["preliminary", "final"]),
        ),
      ),
    db
      .select({
        id: sports.id,
        name: sports.name,
        displayOrder: sports.displayOrder,
        startsAt: sports.startsAt,
        endsAt: sports.endsAt,
        resultLifecycle: sports.resultLifecycle,
      })
      .from(sports)
      .where(eq(sports.eventId, eventId))
      .orderBy(sports.displayOrder, sports.name),
    db
      .select({
        sportId: publications.sportId,
        state: publications.state,
      })
      .from(publications)
      .where(
        and(eq(publications.eventId, eventId), eq(publications.kind, "sport")),
      ),
    db
      .select({
        sportId: entries.sportId,
        participantCount: countDistinct(entryMembers.participantId),
      })
      .from(entries)
      .innerJoin(entryMembers, eq(entryMembers.entryId, entries.id))
      .innerJoin(sports, eq(sports.id, entries.sportId))
      .where(and(eq(sports.eventId, eventId), eq(entries.status, "registered")))
      .groupBy(entries.sportId),
  ]);
  const publicationBySport = new Map(
    sportPublications.map(({ sportId, state }) => [sportId, state]),
  );
  const participantsBySport = new Map(
    sportParticipantTotals.map(({ sportId, participantCount }) => [
      sportId,
      participantCount,
    ]),
  );
  const sportRows = eventSports.map((sport) => {
    const publicationState = publicationBySport.get(sport.id) ?? "hidden";
    return {
      ...sport,
      publicationState,
      participantCount: participantsBySport.get(sport.id) ?? 0,
      status: visibleResultStatus(sport.resultLifecycle, publicationState),
    };
  });
  const published = sportRows.filter(
    (sport) => sport.publicationState !== "hidden",
  );
  return {
    scheduleAsOf: Date.now(),
    participantCount: participantTotals[0]?.total ?? 0,
    participationCount: new Set(
      completedParticipations.map(
        ({ participantId, sportId }) => participantId + ":" + sportId,
      ),
    ).size,
    publishedCount: published.length,
    confirmedCount: sportRows.filter(
      (sport) => sport.resultLifecycle === "final",
    ).length,
    sports: sportRows,
    publishedSportIds: new Set(published.map((sport) => sport.id)),
  };
}
