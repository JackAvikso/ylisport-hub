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
  const view = query.view === "medals" ? "medals" : "schools";
  const db = getDatabase();
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.publicSlug, slug))
    .limit(1);
  if (!event) notFound();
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
  if (!publication) notFound();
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
    view === "schools"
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
      <PublicResultsNavigation
        active="performance"
        eventId={event.id}
        slug={slug}
      />
      <PublicResultHeader
        title={
          view === "medals"
            ? "Enim medaleid võitnud"
            : "Kõrgkoolide tulemusarvestus"
        }
      />
      <nav className="report-tabs" aria-label="Tulemusarvestuse vaated">
        <Link
          aria-current={view === "schools" ? "page" : undefined}
          className={view === "schools" ? "active" : ""}
          href="?view=schools"
        >
          Kõrgkoolide tulemusarvestus
        </Link>
        <Link
          aria-current={view === "medals" ? "page" : undefined}
          className={view === "medals" ? "active" : ""}
          href="?view=medals"
        >
          Poodiumite TOP
        </Link>
      </nav>
      <section
        className={`data-panel public-report-panel performance-report-panel${view === "medals" ? " medal-report-panel" : ""}`}
      >
        <div className="public-result-state-row">
          <span className={`public-status ${publication.state}`}>
            {publication.state === "final"
              ? "Lõplikud tulemused"
              : "Esialgsed tulemused"}
          </span>
        </div>
        {view === "medals" ? (
          <div className="medal-leaderboard">
            <p className="form-note">
              Arvestus põhineb avaldatud spordialade esikolmikutel. Esikoht
              annab 3p, teine koht 2p, kolmas 1p. Võrdse punktisummaga osalejad
              jagavad kohta. See arvestus on informatiivne ja selle alusel
              eraldi ei autasustata.
            </p>
            <div className="medal-leader-grid">
              {(["M", "N"] as const).map((sex) => (
                <section key={sex}>
                  <h2>{sex === "M" ? "Mehed · TOP 10" : "Naised · TOP 10"}</h2>
                  {leaders[sex].length ? (
                    <div className="award-table-wrap">
                      <table className="award-table medal-leader-table">
                        <thead>
                          <tr>
                            <th scope="col">Koht</th>
                            <th scope="col">ID</th>
                            <th scope="col">Nimi</th>
                            <th scope="col">Kõrgkool</th>
                            <th scope="col">Kuld</th>
                            <th scope="col">Hõbe</th>
                            <th scope="col">Pronks</th>
                            <th scope="col">Punktid</th>
                          </tr>
                        </thead>
                        <tbody>
                          {leaders[sex].map((leader) => (
                            <tr key={leader.participantId}>
                              <td>{leader.place}</td>
                              <td>{leader.externalId}</td>
                              <td>{leader.fullName}</td>
                              <td>{leader.institutionName}</td>
                              <td>{leader.gold}</td>
                              <td>{leader.silver}</td>
                              <td>{leader.bronze}</td>
                              <td>
                                <strong>{leader.points}</strong>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="empty-row">Medaleid ei ole veel avaldatud.</p>
                  )}
                </section>
              ))}
            </div>
          </div>
        ) : report ? (
          <SchoolReportTable columns={report.columns} rows={report.rows} />
        ) : null}
      </section>
    </FestivalPublicLayout>
  );
}
