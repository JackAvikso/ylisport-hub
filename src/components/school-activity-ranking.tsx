import type { ReactNode } from "react";
import { formatSchoolActivityPlace } from "@/reports/school-activity-ranking";
import { SchoolName } from "@/components/school-name";
import type { SchoolActivityRankingRow } from "@/reports/school-activity-ranking";

const activityFormat = new Intl.NumberFormat("et-EE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function RankingTable({
  rows,
  emptyMessage,
  showPoints,
}: {
  rows: SchoolActivityRankingRow[];
  emptyMessage: string;
  showPoints: boolean;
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
            {showPoints ? <th scope="col">Aktiivsuse üldarvestus</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.institutionId}>
              <td>{formatSchoolActivityPlace(row)}</td>
              <th scope="row">
                <SchoolName name={row.institutionName} logoOnly />
              </th>
              <td>
                <strong>{activityFormat.format(row.activity)}</strong>
              </td>
              <td>{row.participationCount}</td>
              <td>{row.participantCount}</td>
              {showPoints ? (
                <td>
                  <strong>{row.points}</strong>
                </td>
              ) : null}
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
  showMinimumNote = true,
  showRankingHeading = true,
  showPoints = true,
  status,
}: {
  included: SchoolActivityRankingRow[];
  outside: SchoolActivityRankingRow[];
  minimumParticipants: number;
  showMinimumNote?: boolean;
  showRankingHeading?: boolean;
  showPoints?: boolean;
  status?: ReactNode;
}) {
  return (
    <div className="activity-ranking">
      <div className="activity-ranking-intro">
        <p className="form-note">
          Aktiivsus = osaluskorrad ÷ kõrgkooli osalejate arv.
          {showMinimumNote
            ? ` Arvestusse pääseb vähemalt ${minimumParticipants} osalejaga kõrgkool.`
            : null}
        </p>
        {status}
      </div>
      <section className="public-result-category activity-ranking-section">
        {showRankingHeading ? (
          <div className="panel-heading-row">
            <h2>Aktiivsusarvestus</h2>
            <span>{included.length} kõrgkooli</span>
          </div>
        ) : null}
        <RankingTable
          emptyMessage="Alampiirile vastavaid kõrgkoole ei ole."
          rows={included}
          showPoints={showPoints}
        />
      </section>
      {outside.length > 0 ? (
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
            showPoints={showPoints}
          />
        </section>
      ) : null}
    </div>
  );
}
