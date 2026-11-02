import { SchoolName } from "@/components/school-name";
import type { SchoolActivityRankingRow } from "@/reports/school-activity-ranking";

const activityFormat = new Intl.NumberFormat("et-EE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function RankingTable({
  rows,
  emptyMessage,
}: {
  rows: SchoolActivityRankingRow[];
  emptyMessage: string;
}) {
  if (!rows.length) return <p className="empty-state">{emptyMessage}</p>;
  return (
    <div className="public-table-scroll activity-ranking-scroll">
      <table className="public-results-table activity-ranking-table">
        <thead>
          <tr>
            <th scope="col">Koht</th>
            <th scope="col">Kõrgkool</th>
            <th scope="col">Aktiivsus</th>
            <th scope="col">Osaluskordi</th>
            <th scope="col">Osalejaid</th>
            <th scope="col">Aktiivsuse üldarvestus</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.institutionId}>
              <td>{row.place}.</td>
              <th scope="row">
                <SchoolName name={row.institutionName} />
              </th>
              <td>
                <strong>{activityFormat.format(row.activity)}</strong>
              </td>
              <td>{row.participationCount}</td>
              <td>{row.participantCount}</td>
              <td>
                <strong>{row.points}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SchoolActivityRanking({
  included,
  outside,
  minimumParticipants,
}: {
  included: SchoolActivityRankingRow[];
  outside: SchoolActivityRankingRow[];
  minimumParticipants: number;
}) {
  return (
    <div className="activity-ranking">
      <p className="form-note">
        Aktiivsus = osaluskorrad ÷ kõrgkooli osalejate arv. Arvestusse pääseb
        vähemalt {minimumParticipants} osalejaga kõrgkool.
      </p>
      <section className="public-result-category activity-ranking-section">
        <div className="panel-heading-row">
          <h2>Aktiivsusarvestus</h2>
          <span>{included.length} kõrgkooli</span>
        </div>
        <RankingTable
          emptyMessage="Alampiirile vastavaid kõrgkoole ei ole."
          rows={included}
        />
      </section>
      <section className="public-result-category activity-ranking-section">
        <div className="panel-heading-row">
          <div>
            <h2>Väljaspool arvestust</h2>
            <p>
              Osalejaid on vähem kui määratud alampiir {minimumParticipants}.
            </p>
          </div>
          <span>{outside.length} kõrgkooli</span>
        </div>
        <RankingTable
          emptyMessage="Kõik kõrgkoolid on arvestuses."
          rows={outside}
        />
      </section>
    </div>
  );
}
