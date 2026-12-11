import { and, desc, eq, inArray, isNull, like, ne, or } from "drizzle-orm";
import { rankActivityWinners } from "@/awards/service";
import { getDatabase } from "@/db/client";
import { auditLogs, institutions, publications } from "@/db/schema";
import { getEventOverviewData } from "./event-overview-service";
import { getEventPodiums } from "./event-podiums";
import { rankMedalLeaders } from "./medal-ranking";
import { getPublishedMedalFinishes } from "./medal-ranking-service";
import { buildSchoolActivityRanking } from "./school-activity-ranking";
import { getActivityReport, getPerformanceReport } from "./service";

function leaderGroup<
  T extends { participantId: string; place: string; institutionName: string },
>(sex: "M" | "N", ranked: T[], schoolLabel: (name: string) => string) {
  return {
    sex,
    ranks: Object.fromEntries(
      ranked.map(({ participantId, place }) => [
        participantId,
        Number.parseInt(place, 10),
      ]),
    ),
    rows: ranked
      .filter(({ place }) => Number.parseInt(place, 10) <= 3)
      .map((row) => ({
        ...row,
        school: schoolLabel(row.institutionName),
      })),
  };
}

export async function getSharedEventOverview(event: {
  id: string;
  activityMinimumParticipants: number;
  activityCoefficient: number;
  individualPodiumTopEnabled: boolean;
  individualActivityTopEnabled: boolean;
}) {
  const [statistics, podiums, publishedReports, [latestChange]] =
    await Promise.all([
      getEventOverviewData(event.id, true),
      getEventPodiums(event.id),
      getDatabase()
        .select({ kind: publications.kind })
        .from(publications)
        .where(
          and(
            eq(publications.eventId, event.id),
            isNull(publications.sportId),
            ne(publications.state, "hidden"),
          ),
        ),
      getDatabase()
        .select({ at: auditLogs.createdAt })
        .from(auditLogs)
        .where(
          and(
            eq(auditLogs.eventId, event.id),
            or(
              like(auditLogs.action, "sport.%"),
              like(auditLogs.action, "result.%"),
              like(auditLogs.action, "results.%"),
              like(auditLogs.action, "participant.%"),
              like(auditLogs.action, "registration.%"),
              like(auditLogs.action, "activity.%"),
              like(auditLogs.action, "performance.%"),
              inArray(auditLogs.action, [
                "event.created",
                "event.updated",
                "event.opened",
                "event.finished",
                "event.reopened",
                "event.schools.updated",
                "event.organizer_announcement_updated",
              ]),
            ),
          ),
        )
        .orderBy(desc(auditLogs.createdAt))
        .limit(1),
    ]);
  const activityPublished = publishedReports.some(
    ({ kind }) => kind === "activity",
  );
  const [activity, performance, medalFinishes, schools] = await Promise.all([
    activityPublished || event.individualActivityTopEnabled
      ? getActivityReport(event.id, statistics.publishedSportIds)
      : null,
    publishedReports.some(({ kind }) => kind === "performance")
      ? getPerformanceReport(event.id, statistics.publishedSportIds)
      : null,
    event.individualPodiumTopEnabled
      ? getPublishedMedalFinishes(event.id, statistics.publishedSportIds)
      : null,
    event.individualPodiumTopEnabled || event.individualActivityTopEnabled
      ? getDatabase()
          .select({
            name: institutions.name,
            shortName: institutions.shortName,
          })
          .from(institutions)
          .where(eq(institutions.eventId, event.id))
      : [],
  ]);
  const shortNameBySchool = new Map(
    schools.map(({ name, shortName }) => [name, shortName]),
  );
  const schoolLabel = (name: string) => shortNameBySchool.get(name) || name;

  const visiblePodiumSports = new Set(
    statistics.sports
      .filter((sport) => sport.latestPublicationState !== "hidden")
      .map((sport) => sport.id),
  );
  return {
    lastChangedAt: latestChange?.at.getTime() ?? null,
    statistics,
    podiums: podiums.filter((row) => visiblePodiumSports.has(row.sportId)),
    leaders: {
      medals: medalFinishes
        ? (["M", "N"] as const).map((sex) =>
            leaderGroup(
              sex,
              rankMedalLeaders(medalFinishes, sex, Infinity),
              schoolLabel,
            ),
          )
        : null,
      activity:
        activity && event.individualActivityTopEnabled
          ? (["M", "N"] as const).map((sex) =>
              leaderGroup(
                sex,
                rankActivityWinners(activity.participantRows, sex, Infinity),
                schoolLabel,
              ),
            )
          : null,
    },
    standings: {
      activityRanking:
        activity && activityPublished
          ? buildSchoolActivityRanking(
              activity.schoolRows,
              activity.participantCountBySchool,
              event.activityMinimumParticipants,
              event.activityCoefficient,
            )
          : null,
      performanceRows: performance?.rows ?? null,
    },
  };
}
