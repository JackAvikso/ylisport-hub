import { and, count, countDistinct, desc, eq, inArray } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import {
  auditLogs,
  entries,
  entryMembers,
  participants,
  publications,
  results,
  sports,
} from "@/db/schema";
import { publicSportState } from "@/results/public-sport-state";
import { visibleResultStatus } from "@/domain/result-workflow-status";

export async function getEventOverviewData(
  eventId: string,
  includeLivePublications = false,
) {
  const db = getDatabase();
  const [
    participantTotals,
    completedParticipations,
    eventSports,
    sportPublications,
    sportParticipantTotals,
    livePublications,
  ] = await Promise.all([
    db
      .select({ sex: participants.sex, total: count() })
      .from(participants)
      .where(eq(participants.eventId, eventId))
      .groupBy(participants.sex),
    db
      .select({
        participantId: entryMembers.participantId,
        sex: participants.sex,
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
        showLivePreliminary: sports.showLivePreliminary,
      })
      .from(sports)
      .where(eq(sports.eventId, eventId))
      .orderBy(sports.displayOrder, sports.name),
    db
      .select({
        sportId: publications.sportId,
        state: publications.state,
        publishedAt: publications.publishedAt,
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
    includeLivePublications
      ? db
          .selectDistinctOn([auditLogs.entityId], {
            sportId: auditLogs.entityId,
            enabledAt: auditLogs.createdAt,
          })
          .from(auditLogs)
          .where(
            and(
              eq(auditLogs.eventId, eventId),
              eq(auditLogs.entityType, "sport"),
              eq(auditLogs.action, "results.live_preliminary_enabled"),
            ),
          )
          .orderBy(
            auditLogs.entityId,
            desc(auditLogs.createdAt),
            desc(auditLogs.id),
          )
      : Promise.resolve([]),
  ]);
  const liveEnabledBySport = new Map(
    livePublications.map(({ sportId, enabledAt }) => [sportId, enabledAt]),
  );
  const publicationBySport = new Map(
    sportPublications.map((publication) => [publication.sportId, publication]),
  );
  const participantsBySport = new Map(
    sportParticipantTotals.map(({ sportId, participantCount }) => [
      sportId,
      participantCount,
    ]),
  );
  const sportRows = eventSports.map((sport) => {
    const publication = publicationBySport.get(sport.id);
    const publicationState = publication?.state ?? "hidden";
    const publicState = publicSportState(
      sport.showLivePreliminary,
      publicationState,
      sport.resultLifecycle,
    );
    return {
      ...sport,
      publicationState,
      latestPublicationState:
        publicState === "editing" ? ("preliminary" as const) : publicState,
      latestPublishedAt:
        publicState !== "final" && sport.showLivePreliminary === true
          ? (liveEnabledBySport.get(sport.id) ??
            (publicationState === "preliminary"
              ? publication?.publishedAt
              : null) ??
            null)
          : (publication?.publishedAt ?? null),
      participantCount: participantsBySport.get(sport.id) ?? 0,
      status: visibleResultStatus(sport.resultLifecycle, publicationState),
    };
  });
  const published = sportRows.filter(
    (sport) => sport.publicationState !== "hidden",
  );
  const participations = new Map(
    completedParticipations.map(({ participantId, sportId, sex }) => [
      participantId + ":" + sportId,
      sex,
    ]),
  );
  const bySex = (sex: "M" | "N") => {
    const participantCount =
      participantTotals.find((row) => row.sex === sex)?.total ?? 0;
    let completed = 0;
    for (const participationSex of participations.values()) {
      if (participationSex === sex) completed++;
    }
    return {
      participantCount,
      average: participantCount ? completed / participantCount : null,
    };
  };
  return {
    scheduleAsOf: Date.now(),
    participantCount: participantTotals.reduce(
      (sum, row) => sum + row.total,
      0,
    ),
    participationCount: participations.size,
    breakdown: { men: bySex("M"), women: bySex("N") },
    publishedCount: published.length,
    confirmedCount: sportRows.filter(
      (sport) => sport.resultLifecycle === "final",
    ).length,
    sports: sportRows,
    publishedSportIds: new Set(published.map((sport) => sport.id)),
  };
}
