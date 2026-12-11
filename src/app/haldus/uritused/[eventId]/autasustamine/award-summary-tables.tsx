import { SchoolActivityRanking } from "@/components/school-activity-ranking";
import type { AwardSummaryData } from "@/awards/summary-service";

export function AwardPerformanceTable({
  rows,
}: {
  rows: AwardSummaryData["performanceRows"];
}) {
  return (
    <div className="award-table-wrap">
      <table className="award-table">
        <thead>
          <tr>
            <th>Koht</th>
            <th>Kõrgkool</th>
            <th>Kokku</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.institutionId}>
              <td>{row.place}</td>
              <td>
                <strong>{row.institutionName}</strong>
              </td>
              <td>
                <strong>{row.total}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AwardActivityRanking({
  summary,
  showPoints,
}: {
  summary: AwardSummaryData;
  showPoints: boolean;
}) {
  return (
    <SchoolActivityRanking
      showPoints={showPoints}
      included={summary.activityRanking.included}
      outside={summary.activityRanking.outside}
      minimumParticipants={summary.minimumParticipants}
    />
  );
}
