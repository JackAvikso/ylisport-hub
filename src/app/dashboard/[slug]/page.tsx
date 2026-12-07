import { and, eq, isNull, ne } from "drizzle-orm";
import { notFound } from "next/navigation";
import { EventOverviewHeading } from "@/components/event-overview-heading";
import { EventScheduleSidebar } from "@/components/event-schedule-sidebar";
import { EventOverviewPanels } from "@/components/event-overview-panels";
import { getDatabase } from "@/db/client";
import { events, publications } from "@/db/schema";
import { getEventOverviewData } from "@/reports/event-overview-service";
import { buildSchoolActivityRanking } from "@/reports/school-activity-ranking";
import { getActivityReport, getPerformanceReport } from "@/reports/service";
import { DashboardAutoRefresh } from "./dashboard-auto-refresh";

export default async function PublicDashboardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = getDatabase();
  const [event] = await db
    .select({
      id: events.id,
      status: events.status,
      name: events.name,
      logoPath: events.logoPath,
      themeColor: events.themeColor,
      activityMinimumParticipants: events.activityMinimumParticipants,
      activityCoefficient: events.activityCoefficient,
    })
    .from(events)
    .where(and(eq(events.publicSlug, slug), ne(events.status, "draft")))
    .limit(1);
  if (!event) notFound();

  const [statistics, publishedReports] = await Promise.all([
    getEventOverviewData(event.id),
    db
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
  const [activity, performance] = await Promise.all([
    publishedReports.some(({ kind }) => kind === "activity")
      ? getActivityReport(event.id, statistics.publishedSportIds)
      : null,
    publishedReports.some(({ kind }) => kind === "performance")
      ? getPerformanceReport(event.id, statistics.publishedSportIds)
      : null,
  ]);
  const activityRanking = activity
    ? buildSchoolActivityRanking(
        activity.schoolRows,
        activity.participantCountBySchool,
        event.activityMinimumParticipants,
        event.activityCoefficient,
      )
    : null;

  return (
    <main
      className="event-theme public-event-dashboard"
      data-theme={event.themeColor}
    >
      <DashboardAutoRefresh />
      <div className="public-event-dashboard-content">
        <EventOverviewHeading event={event} />
        <div className="public-event-dashboard-layout">
          <EventOverviewPanels
            statistics={statistics}
            standings={{
              activityRanking,
              performanceRows: performance?.rows ?? null,
            }}
          />
          <EventScheduleSidebar
            initialNow={statistics.scheduleAsOf}
            sports={statistics.sports.map(({ id, name, startsAt, endsAt }) => ({
              id,
              name,
              startsAt: startsAt.getTime(),
              endsAt: endsAt?.getTime() ?? null,
            }))}
          />
        </div>
      </div>
    </main>
  );
}
