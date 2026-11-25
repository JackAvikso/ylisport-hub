import { and, eq, isNull } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { events, publications } from "@/db/schema";
import { getActivityReport, getPerformanceReport } from "@/reports/service";
import { buildSchoolActivityRanking } from "@/reports/school-activity-ranking";
import type { AwardPublicationState } from "./service";

export async function getAwardSummaryData(eventId: string) {
  const [performance, activity, publicationRows, [event]] = await Promise.all([
    getPerformanceReport(eventId),
    getActivityReport(eventId),
    getDatabase()
      .select({ kind: publications.kind, state: publications.state })
      .from(publications)
      .where(
        and(eq(publications.eventId, eventId), isNull(publications.sportId)),
      ),
    getDatabase()
      .select({
        coefficient: events.activityCoefficient,
        minimum: events.activityMinimumParticipants,
      })
      .from(events)
      .where(eq(events.id, eventId))
      .limit(1),
  ]);
  const publicationState = (
    kind: "performance" | "activity",
  ): AwardPublicationState =>
    publicationRows.find((row) => row.kind === kind)?.state ?? "hidden";
  const minimumParticipants = event?.minimum ?? 0;

  return {
    performanceRows: performance.rows.map((row) => ({
      institutionId: row.institutionId,
      institutionName: row.institutionName,
      place: row.place,
      total: row.total,
    })),
    performanceState: publicationState("performance"),
    activityRanking: buildSchoolActivityRanking(
      activity.schoolRows,
      activity.participantCountBySchool,
      minimumParticipants,
      event?.coefficient ?? 24,
    ),
    activityState: publicationState("activity"),
    minimumParticipants,
  };
}

export type AwardSummaryData = Awaited<ReturnType<typeof getAwardSummaryData>>;
