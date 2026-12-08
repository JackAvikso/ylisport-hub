import type { CSSProperties } from "react";
import type { VisibleResultStatus } from "@/domain/result-workflow-status";

type SportSummary = {
  id: string;
  name: string;
  participantCount: number;
  status: VisibleResultStatus;
};

const statuses = [
  { key: "final", label: "Lõplikud tulemused avaldatud" },
  { key: "preliminary", label: "Esialgsed tulemused avaldatud" },
  { key: "in-progress", label: "Tulemused sisestamisel" },
  { key: "empty", label: "Tulemusi pole" },
] as const;

export function EventStatisticsSummary({
  participantCount,
  participationCount,
  publishedCount,
  confirmedCount,
  sports,
  breakdown,
  detailedCards = false,
}: {
  participantCount: number;
  participationCount: number;
  publishedCount: number;
  confirmedCount: number;
  sports: SportSummary[];
  breakdown: Record<
    "men" | "women",
    { participantCount: number; average: number | null }
  >;
  detailedCards?: boolean;
}) {
  const total = sports.length;
  const percentage = (value: number) => (total ? (value / total) * 100 : 0);
  const topSports = sports
    .filter((sport) => sport.participantCount > 0)
    .sort((a, b) => b.participantCount - a.participantCount)
    .slice(0, detailedCards ? 5 : 7);
  const counts = {
    final: 0,
    preliminary: 0,
    "in-progress": 0,
    empty: 0,
  };
  for (const sport of sports) counts[sport.status]++;
  // Final results also count toward the earlier publication milestone.
  const preliminaryOrFinal = counts.preliminary + counts.final;
  const publishedPercentage =
    total > 0 && preliminaryOrFinal === total
      ? 100
      : Math.min(99, Math.round(percentage(preliminaryOrFinal)));
  const finalPercentage =
    total > 0 && counts.final === total
      ? 100
      : Math.min(99, Math.round(percentage(counts.final)));
  const visibleStatuses = statuses.filter(
    ({ key }) => detailedCards || key !== "empty" || counts.empty > 0,
  );
  const metrics = [
    ["Osalejaid nimekirjas", participantCount],
    ["Sooritatud osalusi", participationCount],
    ["Spordialasid kokku", total],
    [
      detailedCards ? "Avaldatud tulemusi" : "Lõplikud tulemused",
      detailedCards
        ? `${publishedPercentage}%`
        : `${confirmedCount} / ${total}`,
    ],
  ] as const;
  const averageFormat = new Intl.NumberFormat("et-EE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const average = (value: number | null) =>
    value === null ? "—" : averageFormat.format(value);
  const details = [
    [
      ["Mehi", breakdown.men.participantCount],
      ["Naisi", breakdown.women.participantCount],
    ],
    [
      ["Meestel keskmiselt", average(breakdown.men.average)],
      ["Naistel keskmiselt", average(breakdown.women.average)],
    ],
  ] as const;
  const icons = ["♙", "ϟ", "▱", "✓"] as const;
  const progress = [
    ["Esialgsed tulemused avaldatud", publishedCount],
    ["Lõplikud tulemused kinnitatud", confirmedCount],
  ] as const;

  return (
    <>
      <dl
        className={
          detailedCards
            ? "event-stat-grid event-stat-grid-detailed"
            : "event-stat-grid"
        }
      >
        {metrics.map(([label, value], index) => (
          <div className="event-stat-card" key={label}>
            <dt>{label}</dt>
            <dd>
              <span className="event-stat-value">
                {detailedCards && typeof value === "number"
                  ? value.toLocaleString("et-EE")
                  : value}
              </span>
              {detailedCards && details[index] ? (
                <span className="event-stat-breakdown">
                  {details[index].map(([name, count]) => (
                    <span key={name}>
                      <span>{name}</span> <strong>{count}</strong>
                    </span>
                  ))}
                </span>
              ) : null}
              {detailedCards && index === 3 ? (
                <span className="event-stat-breakdown event-publication-breakdown">
                  <span>
                    <span>Avaldatud</span>
                    <strong>
                      {preliminaryOrFinal}/{total}
                    </strong>
                  </span>
                  <span>
                    <span>Sisestamisel</span>
                    <strong>{counts["in-progress"]}</strong>
                  </span>
                  <span className="event-publication-missing">
                    <span>Puudu</span> <strong>{counts.empty}</strong>
                  </span>
                </span>
              ) : null}
              {detailedCards && index === 3 ? (
                <div
                  className="event-publication-progress"
                  role="progressbar"
                  aria-label="Avaldatud tulemuste osakaal"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={publishedPercentage}
                  aria-valuetext={
                    preliminaryOrFinal +
                    "/" +
                    total +
                    " avaldatud, " +
                    counts["in-progress"] +
                    " sisestamisel"
                  }
                >
                  <span
                    className="is-final"
                    style={{ width: percentage(preliminaryOrFinal) + "%" }}
                  />
                  <span
                    className="is-preliminary"
                    style={{ width: percentage(counts["in-progress"]) + "%" }}
                  />
                  <span
                    className="is-empty"
                    style={{ width: percentage(counts.empty) + "%" }}
                  />
                </div>
              ) : null}
              {detailedCards ? (
                <span className="event-stat-icon" aria-hidden="true">
                  {icons[index]}
                </span>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>
      <div className="event-overview-charts">
        <section
          className="event-overview-chart"
          aria-labelledby="event-top-sports"
        >
          <h2 id="event-top-sports">Populaarseimad alad</h2>
          {topSports.length ? (
            <ol className="event-overview-sport-bars">
              {topSports.map((sport) => (
                <li key={sport.id}>
                  <span>{sport.name}</span>
                  <span aria-hidden="true" className="event-overview-bar-track">
                    <span
                      style={{
                        width: `${(100 * sport.participantCount) / topSports[0].participantCount}%`,
                      }}
                    />
                  </span>
                  <strong>{sport.participantCount}</strong>
                </li>
              ))}
            </ol>
          ) : (
            <p>Spordialade tulemusi veel ei ole</p>
          )}
        </section>
        {!detailedCards ? (
          <section
            className={
              detailedCards
                ? "event-overview-chart event-status-card"
                : "event-overview-chart"
            }
            aria-labelledby="event-sport-states"
          >
            <h2 id="event-sport-states">Tulemuste staatus</h2>
            {detailedCards ? (
              <div className="event-status-summary">
                <div
                  className="event-status-ring"
                  style={
                    {
                      "--final-progress": percentage(counts.final) + "%",
                      "--status-progress": total ? "100%" : "0%",
                      "--preliminary-progress":
                        percentage(counts.final + counts.preliminary) + "%",
                      "--entry-progress":
                        percentage(
                          counts.final +
                            counts.preliminary +
                            counts["in-progress"],
                        ) + "%",
                    } as CSSProperties
                  }
                >
                  <div className="event-status-ring-label">
                    <strong>
                      {finalPercentage}
                      <small>%</small>
                    </strong>
                    <span>Lõplikud</span>
                  </div>
                </div>
                <dl className="event-overview-status-list">
                  {visibleStatuses.map(({ key, label }) => (
                    <div key={key}>
                      <dt>
                        <span aria-hidden="true" className={`is-${key}`} />
                        {label}
                      </dt>
                      <dd>
                        {key === "preliminary"
                          ? preliminaryOrFinal
                          : counts[key]}
                        /{total}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : (
              <>
                <div className="event-overview-status-track" aria-hidden="true">
                  {visibleStatuses.map(({ key }) => (
                    <span
                      className={`is-${key}`}
                      key={key}
                      style={{ width: `${percentage(counts[key])}%` }}
                    />
                  ))}
                </div>
                <dl className="event-overview-status-list">
                  {visibleStatuses.map(({ key, label }) => (
                    <div key={key}>
                      <dt>
                        <span aria-hidden="true" className={`is-${key}`} />
                        {label}
                      </dt>
                      <dd>{counts[key]}</dd>
                    </div>
                  ))}
                </dl>
                <dl className="event-overview-publication">
                  {progress.map(([label, count]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>
                        {count}/{total} · {Math.round(percentage(count))}%
                      </dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </section>
        ) : null}
      </div>
    </>
  );
}
