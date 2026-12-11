import { MedalLeaderboard } from "@/components/public-leaderboards";
import { and, eq, isNull, ne } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicResultHeader } from "@/components/public-result-header";
import { FestivalPublicLayout } from "@/components/festival-public-layout";
import { PublicResultsNavigation } from "@/components/public-results-navigation";
import { SchoolReportTable } from "@/components/report-tables";
import { getDatabase } from "@/db/client";
import { events, publications } from "@/db/schema";
import { getPerformanceReport } from "@/reports/service";
import { rankMedalLeaders } from "@/reports/medal-ranking";
import { getPublishedMedalFinishes } from "@/reports/medal-ranking-service";

export default async function PublicPerformancePage({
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
  if (query.view === "medals" && !event.individualPodiumTopEnabled) notFound();
  const [publication] = await db
    .select()
    .from(publications)
    .where(
      and(
        eq(publications.eventId, event.id),
        eq(publications.kind, "performance"),
        isNull(publications.sportId),
        ne(publications.state, "hidden"),
      ),
    )
    .limit(1);
  const view =
    query.view === "medals" ||
    (!publication && event.individualPodiumTopEnabled)
      ? "medals"
      : "schools";
  const sportPubs = await db
    .select({ sportId: publications.sportId })
    .from(publications)
    .where(
      and(
        eq(publications.eventId, event.id),
        eq(publications.kind, "sport"),
        ne(publications.state, "hidden"),
      ),
    );
  const publishedSportIds = new Set(
    sportPubs.flatMap((row) => (row.sportId ? [row.sportId] : [])),
  );
  const [report, finishes] = await Promise.all([
    view === "schools" && publication
      ? getPerformanceReport(event.id, publishedSportIds)
      : Promise.resolve(null),
    view === "medals"
      ? getPublishedMedalFinishes(event.id, publishedSportIds)
      : Promise.resolve([]),
  ]);
  const leaders = {
    M: rankMedalLeaders(finishes, "M"),
    N: rankMedalLeaders(finishes, "N"),
  };
  return (
    <FestivalPublicLayout eventName={event.name} logoPath={event.logoPath}>
      <PublicResultsNavigation active="performance" slug={slug} />
      <PublicResultHeader
        title={
          view === "medals"
            ? "Enim medaleid võitnud"
            : "Kõrgkoolide tulemusarvestus"
        }
      />
      <nav className="report-tabs" aria-label="Tulemusarvestuse vaated">
        {publication ? (
          <Link
            aria-current={view === "schools" ? "page" : undefined}
            className={view === "schools" ? "active" : ""}
            href="?view=schools"
          >
            Kõrgkoolide tulemusarvestus
          </Link>
        ) : null}
        {event.individualPodiumTopEnabled ? (
          <Link
            aria-current={view === "medals" ? "page" : undefined}
            className={view === "medals" ? "active" : ""}
            href="?view=medals"
          >
            Individuaalse Poodiumite TOP
          </Link>
        ) : null}
      </nav>
      <section
        className={`data-panel public-report-panel performance-report-panel${view === "medals" ? " medal-report-panel" : ""}`}
      >
        {view === "schools" && publication ? (
          <div className="public-result-state-row">
            <span className={`public-status ${publication.state}`}>
              {publication.state === "final"
                ? "Lõplikud tulemused"
                : "Esialgsed tulemused"}
            </span>
          </div>
        ) : null}
        {view === "medals" ? (
          <MedalLeaderboard leaders={leaders} logoOnly inlineNote />
        ) : report ? (
          <SchoolReportTable
            columns={report.columns}
            rows={report.rows}
            logoOnly
          />
        ) : (
          <p>Kõrgkoolide tulemusarvestust ei ole veel avaldatud.</p>
        )}
      </section>
    </FestivalPublicLayout>
  );
}
