import { and, eq, isNull, ne } from "drizzle-orm";
import { rankActivityWinners } from "@/awards/service";
import { getDatabase } from "@/db/client";
import { institutions, publications } from "@/db/schema";
import { getEventOverviewData } from "./event-overview-service";
import { getEventPodiums } from "./event-podiums";
import { rankMedalLeaders } from "./medal-ranking";
import { getPublishedMedalFinishes } from "./medal-ranking-service";
import { buildSchoolActivityRanking } from "./school-activity-ranking";
import { getActivityReport, getPerformanceReport } from "./service";

export async function getSharedEventOverview(event: {
  id: string;
  activityMinimumParticipants: number;
  activityCoefficient: number;
  individualPodiumTopEnabled: boolean;
  individualActivityTopEnabled: boolean;
}) {
  const [statistics, podiums, publishedReports] = await Promise.all([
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
    statistics,
    podiums: podiums.filter((row) => visiblePodiumSports.has(row.sportId)),
    leaders: {
      medals: medalFinishes
        ? (["M", "N"] as const).map((sex) => ({
            sex,
            rows: rankMedalLeaders(medalFinishes, sex, 3).map((row) => ({
              ...row,
              school: schoolLabel(row.institutionName),
            })),
          }))
        : null,
      activity:
        activity && event.individualActivityTopEnabled
          ? (["M", "N"] as const).map((sex) => ({
              sex,
              rows: rankActivityWinners(activity.participantRows, sex, 3).map(
                (row) => ({
                  ...row,
                  school: schoolLabel(row.institutionName),
                }),
              ),
            }))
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
