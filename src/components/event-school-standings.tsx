import type { AwardSummaryData } from "@/awards/summary-service";
import { formatSchoolActivityPlace } from "@/reports/school-activity-ranking";

import { AnimatedSchoolStandingRows } from "./animated-school-standing-rows";

export function EventSchoolStandings({
  summary,
}: {
  summary: {
    activityRanking: AwardSummaryData["activityRanking"] | null;
    performanceRows: AwardSummaryData["performanceRows"] | null;
  };
}) {
  const { activityRanking, performanceRows } = summary;
  const activityRows = activityRanking?.included ?? [];
  const hasPerformanceResults =
    performanceRows?.some((row) => row.total !== 0) ?? false;
  return (
    <div className="event-overview-charts">
      <section
        className="event-overview-chart event-chart-performance"
        aria-labelledby="event-overview-performance"
      >
        <h2 id="event-overview-performance">Tulemusarvestus</h2>
        {performanceRows === null ? (
          <p>Tulemusarvestust ei ole veel avaldatud.</p>
        ) : hasPerformanceResults ? (
          <table
            aria-labelledby="event-overview-performance"
            className="event-overview-standings"
          >
            <thead>
              <tr>
                <th scope="col">Koht</th>
                <th scope="col">Kõrgkool</th>
                <th scope="col">Kokku</th>
              </tr>
            </thead>
            <AnimatedSchoolStandingRows
              kind="performance"
              rows={performanceRows.map((row) => ({
                id: row.institutionId,
                name: row.institutionName,
                place: String(row.place),
                score: row.total,
              }))}
            />
          </table>
        ) : (
          <p>Tulemusi veel ei ole.</p>
        )}
      </section>
      <section
        className="event-overview-chart event-chart-activity"
        aria-labelledby="event-overview-activity"
      >
        <h2 id="event-overview-activity">Aktiivsusarvestus</h2>
        {activityRanking === null ? (
          <p>Aktiivsusarvestust ei ole veel avaldatud.</p>
        ) : activityRows.length ? (
          <div className="event-overview-standings-scroll">
            <table
              aria-labelledby="event-overview-activity"
              className="event-overview-standings event-overview-standings-activity"
            >
              <thead>
                <tr>
                  <th scope="col">Koht</th>
                  <th scope="col">Kõrgkool</th>
                  <th scope="col">Aktiivsus</th>
                  <th scope="col">Osaluskordi</th>
                  <th scope="col">Osalejaid</th>
                </tr>
              </thead>
              <AnimatedSchoolStandingRows
                kind="activity"
                rows={activityRows.map((row) => ({
                  id: row.institutionId,
                  name: row.institutionName,
                  place: formatSchoolActivityPlace(row),
                  score: row.activity,
                  counts: [row.participationCount, row.participantCount],
                }))}
              />
            </table>
          </div>
        ) : (
          <p>Tulemusi veel ei ole.</p>
        )}
      </section>
    </div>
  );
}
