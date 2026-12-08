import type { AwardSummaryData } from "@/awards/summary-service";
import { formatSchoolActivityPlace } from "@/reports/school-activity-ranking";

const points = new Intl.NumberFormat("et-EE", { maximumFractionDigits: 4 });
const activity = new Intl.NumberFormat("et-EE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function SchoolStandingPlace({ place }: { place: string | number }) {
  const rank = Number.parseInt(String(place), 10);
  return rank >= 1 && rank <= 3 ? (
    <span className="event-podium-place" data-place={rank}>
      {place}
    </span>
  ) : (
    <>{place}</>
  );
}

export function EventSchoolStandings({
  summary,
}: {
  summary: {
    activityRanking: AwardSummaryData["activityRanking"] | null;
    performanceRows: AwardSummaryData["performanceRows"] | null;
  };
}) {
  const { activityRanking, performanceRows } = summary;
  const activityRows = [
    ...(activityRanking?.included ?? []).map((row) => ({
      ...row,
      rank: formatSchoolActivityPlace(row),
    })),
    ...(activityRanking?.outside ?? []).map((row) => ({ ...row, rank: "–" })),
  ];
  return (
    <div className="event-overview-charts">
      <section
        className="event-overview-chart"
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
              <tbody>
                {activityRows.map((row) => (
                  <tr key={row.institutionId}>
                    <td>
                      <SchoolStandingPlace place={row.rank} />
                    </td>
                    <th scope="row">{row.institutionName}</th>
                    <td className="event-overview-standings-score">
                      {activity.format(row.activity)}
                    </td>
                    <td>{points.format(row.participationCount)}</td>
                    <td>{points.format(row.participantCount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>Kõrgkoole pole veel lisatud.</p>
        )}
        {activityRanking?.outside.length ? (
          <p className="event-overview-standings-note">
            Kriips koha veerus tähistab kõrgkooli, kes jääb arvestusest välja.
          </p>
        ) : null}
      </section>
      <section
        className="event-overview-chart"
        aria-labelledby="event-overview-performance"
      >
        <h2 id="event-overview-performance">Tulemusarvestus</h2>
        {performanceRows === null ? (
          <p>Tulemusarvestust ei ole veel avaldatud.</p>
        ) : performanceRows.length ? (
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
            <tbody>
              {performanceRows.map((row) => (
                <tr key={row.institutionId}>
                  <td>
                    <SchoolStandingPlace place={row.place} />
                  </td>
                  <th scope="row">{row.institutionName}</th>
                  <td className="event-overview-standings-score">
                    {points.format(row.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>Kõrgkoole pole veel lisatud.</p>
        )}
      </section>
    </div>
  );
}
