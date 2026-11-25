import type { AwardsData, AwardPublicationState } from "@/awards/service";
import type { AwardSummaryData } from "@/awards/summary-service";
import { awardStatusLabels, type AwardStatus } from "./award-status";

function publicationLabel(state: AwardPublicationState) {
  return state === "final"
    ? "Kinnitatud"
    : state === "preliminary"
      ? "Esialgne"
      : "Tulemus puudub";
}

export function AwardOverview({
  data,
  summaries,
  statuses,
  valuableState,
}: {
  data: AwardsData;
  summaries: AwardSummaryData;
  statuses: Record<string, AwardStatus>;
  valuableState: AwardPublicationState;
}) {
  const rows = [
    ...data.sports.map((sport) => ({
      key: sport.id,
      number: String(sport.displayOrder),
      name: sport.name,
      state: sport.publicationState,
    })),
    {
      key: "activity",
      number: "–",
      name: "Individuaalse aktiivsuse TOP",
      state: data.activityPublicationState,
    },
    {
      key: "valuable",
      number: "–",
      name: "Väärtuslikumad osalejad",
      state: valuableState,
    },
    {
      key: "performance",
      number: "–",
      name: "Tulemusarvestus",
      state: summaries.performanceState,
    },
    {
      key: "activity-ranking",
      number: "–",
      name: "Aktiivsusarvestus",
      state: summaries.activityState,
    },
  ].filter(
    (row) => row.key !== "activity" || data.event.individualActivityTopEnabled,
  );
  const readyCount = rows.filter(
    (row) => (statuses[row.key] ?? "working") === "ready",
  ).length;
  const awardedCount = rows.filter(
    (row) => statuses[row.key] === "awarded",
  ).length;

  return (
    <section className="data-panel awards-overview">
      <div className="awards-overview-heading">
        <h2>Ülevaade</h2>
        <p>
          Valmis {readyCount}, autasustatud {awardedCount}/{rows.length}
        </p>
      </div>
      <div className="award-table-wrap">
        <table className="award-table">
          <thead>
            <tr>
              <th>Nr</th>
              <th>Ala või arvestus</th>
              <th>Tulemuse olek</th>
              <th>Autasustamise olek</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <td>{row.number}</td>
                <td>
                  <strong>{row.name}</strong>
                </td>
                <td>
                  <span className={`public-status ${row.state}`}>
                    {(row.key === "performance" ||
                      row.key === "activity-ranking") &&
                    row.state === "hidden"
                      ? "Avaldamata"
                      : publicationLabel(row.state)}
                  </span>
                </td>
                <td>{awardStatusLabels[statuses[row.key] ?? "working"]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
