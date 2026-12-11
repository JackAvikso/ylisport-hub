import { ActivityLeaderboard } from "@/components/public-leaderboards";
import { and, eq, isNull, ne } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { rankActivityWinners } from "@/awards/service";
import { SchoolActivityRanking } from "@/components/school-activity-ranking";
import { SchoolReportTable } from "@/components/report-tables";
import { PublicResultHeader } from "@/components/public-result-header";
import { FestivalPublicLayout } from "@/components/festival-public-layout";
import { PublicResultsNavigation } from "@/components/public-results-navigation";
import { getDatabase } from "@/db/client";
import { events, publications, sports } from "@/db/schema";
import { getActivityReport } from "@/reports/service";
import { buildSchoolActivityRanking } from "@/reports/school-activity-ranking";

export default async function PublicActivityPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const db = getDatabase();
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.publicSlug, slug))
    .limit(1);
  if (!event) notFound();
  if (query.view === "top" && !event.individualActivityTopEnabled) notFound();
  const [publication] = await db
    .select()
    .from(publications)
    .where(
      and(
        eq(publications.eventId, event.id),
        eq(publications.kind, "activity"),
        isNull(publications.sportId),
        ne(publications.state, "hidden"),
      ),
    )
    .limit(1);
  const sportStates = await db
    .select({ sportId: sports.id, state: publications.state })
    .from(sports)
    .leftJoin(
      publications,
      and(
        eq(publications.eventId, event.id),
        eq(publications.sportId, sports.id),
        eq(publications.kind, "sport"),
      ),
    )
    .where(eq(sports.eventId, event.id));
  const allSportsFinal =
    sportStates.length > 0 &&
    sportStates.every(({ state }) => state === "final");
  const rankingState =
    publication?.state === "final" || allSportsFinal ? "final" : "preliminary";
  const report = await getActivityReport(
    event.id,
    new Set(
      sportStates
        .filter(({ state }) => state === "preliminary" || state === "final")
        .map(({ sportId }) => sportId),
    ),
  );
  const view =
    query.view === "top" ||
    (!publication &&
      event.individualActivityTopEnabled &&
      query.view !== "schools")
      ? "top"
      : query.view === "schools"
        ? "schools"
        : "ranking";
  const ranking = buildSchoolActivityRanking(
    report.schoolRows,
    report.participantCountBySchool,
    event.activityMinimumParticipants,
    event.activityCoefficient,
  );
  const leaders = {
    M: rankActivityWinners(report.participantRows, "M", 10),
    N: rankActivityWinners(report.participantRows, "N", 10),
  };
  return (
    <FestivalPublicLayout eventName={event.name} logoPath={event.logoPath}>
      <PublicResultsNavigation active="activity" slug={slug} />
      <PublicResultHeader
        title={
          view === "ranking"
            ? "Kõrgkoolide aktiivsusarvestus"
            : view === "top"
              ? "Individuaalse aktiivsuse TOP"
              : "Kõrgkoolide osalused"
        }
      />
      <nav className="report-tabs">
        {publication ? (
          <Link
            aria-current={view === "ranking" ? "page" : undefined}
            className={view === "ranking" ? "active" : ""}
            href="?view=ranking"
          >
            Kõrgkoolide aktiivsusarvestus
          </Link>
        ) : null}
        <Link
          aria-current={view === "schools" ? "page" : undefined}
          className={view === "schools" ? "active" : ""}
          href="?view=schools"
        >
          Kõrgkoolide osalused
        </Link>
        {event.individualActivityTopEnabled ? (
          <Link
            aria-current={view === "top" ? "page" : undefined}
            className={view === "top" ? "active" : ""}
            href="?view=top"
          >
            Individuaalse aktiivsuse TOP
          </Link>
        ) : null}
      </nav>
      <section className="data-panel public-activity-panel">
        {view === "ranking" && publication ? (
          <div className="public-result-state-row">
            <span className={`public-status ${rankingState}`}>
              {rankingState === "final"
                ? "Lõplikud tulemused"
                : "Esialgsed tulemused"}
            </span>
          </div>
        ) : null}
        {view === "ranking" ? (
          publication ? (
            <SchoolActivityRanking
              included={ranking.included}
              minimumParticipants={event.activityMinimumParticipants}
              outside={ranking.outside}
              showMinimumNote={false}
              showPoints={event.activityCoefficient !== 0}
            />
          ) : (
            <p>Kõrgkoolide aktiivsusarvestust ei ole veel avaldatud.</p>
          )
        ) : view === "top" ? (
          <ActivityLeaderboard leaders={leaders} logoOnly />
        ) : (
          <SchoolReportTable
            logoOnly
            columns={report.columns}
            rows={report.schoolRows}
          />
        )}
      </section>
    </FestivalPublicLayout>
  );
}
