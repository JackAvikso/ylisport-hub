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
import { events, publications } from "@/db/schema";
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
  const report = await getActivityReport(
    event.id,
    new Set(sportPubs.flatMap((row) => (row.sportId ? [row.sportId] : []))),
  );
  const view =
    query.view === "schools" || query.view === "top" ? query.view : "ranking";
  const ranking = buildSchoolActivityRanking(
    report.schoolRows,
    report.participantCountBySchool,
    event.activityMinimumParticipants,
  );
  const leaders = {
    M: rankActivityWinners(report.participantRows, "M", 10),
    N: rankActivityWinners(report.participantRows, "N", 10),
  };
  return (
    <FestivalPublicLayout eventName={event.name} logoPath={event.logoPath}>
      <PublicResultsNavigation
        active="activity"
        eventId={event.id}
        slug={slug}
      />
      <PublicResultHeader
        title={
          view === "ranking"
            ? "Kõrgkoolide aktiivsusarvestus"
            : view === "top"
              ? "Aktiivsemad osalejad"
              : "Kõrgkoolide kaupa"
        }
      />
      <nav className="report-tabs">
        <Link
          aria-current={view === "ranking" ? "page" : undefined}
          className={view === "ranking" ? "active" : ""}
          href="?view=ranking"
        >
          Kõrgkoolide aktiivsusarvestus
        </Link>
        <Link
          aria-current={view === "schools" ? "page" : undefined}
          className={view === "schools" ? "active" : ""}
          href="?view=schools"
        >
          Kõrgkoolide kaupa
        </Link>
        <Link
          aria-current={view === "top" ? "page" : undefined}
          className={view === "top" ? "active" : ""}
          href="?view=top"
        >
          Aktiivsemad osalejad
        </Link>
      </nav>
      <section className="data-panel public-activity-panel">
        <div className="public-result-state-row">
          <span className={`public-status ${publication.state}`}>
            {publication.state === "final"
              ? "Lõplikud tulemused"
              : "Esialgsed tulemused"}
          </span>
        </div>
        {view === "ranking" ? (
          <SchoolActivityRanking
            included={ranking.included}
            minimumParticipants={event.activityMinimumParticipants}
            outside={ranking.outside}
          />
        ) : view === "top" ? (
          <div className="public-activity-top">
            <p className="form-note">
              Järjestus põhineb avaldatud spordialade osaluste arvul. Osalus
              jõuab aktiivsusarvestusse kui on vähemalt esialgsed tulemused
              avaldatud.
            </p>
            <div className="activity-winner-grid">
              {(["M", "N"] as const).map((sex) => (
                <section key={sex}>
                  <h2>{sex === "M" ? "Mehed · TOP 10" : "Naised · TOP 10"}</h2>
                  {leaders[sex].length ? (
                    <div className="award-table-wrap">
                      <table className="award-table">
                        <thead>
                          <tr>
                            <th>Koht</th>
                            <th>ID</th>
                            <th>Nimi</th>
                            <th>Kõrgkool</th>
                            <th>Osalusi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {leaders[sex].map((participant) => (
                            <tr key={participant.participantId}>
                              <td>{participant.place}</td>
                              <td>{participant.externalId}</td>
                              <td>{participant.fullName}</td>
                              <td>{participant.institutionName}</td>
                              <td>
                                <strong>{participant.total}</strong>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="empty-row">Osalusi ei ole.</p>
                  )}
                </section>
              ))}
            </div>
          </div>
        ) : (
          <SchoolReportTable
            columns={report.columns}
            rows={report.schoolRows}
          />
        )}
      </section>
    </FestivalPublicLayout>
  );
}
