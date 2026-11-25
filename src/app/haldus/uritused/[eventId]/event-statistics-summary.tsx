import type { VisibleResultStatus } from "@/domain/result-workflow-status";

type SportSummary = {
  id: string;
  name: string;
  participantCount: number;
  status: VisibleResultStatus;
  registrationOpen: boolean;
};

const statuses = [
  { key: "final", label: "Lõplik" },
  { key: "preliminary", label: "Esialgne" },
  { key: "in-progress", label: "Sisestamine pooleli" },
  { key: "registration", label: "Registreerimiseks avatud" },
  { key: "empty", label: "Tulemused puuduvad" },
] as const;

export function EventStatisticsSummary({
  participantCount,
  participationCount,
  publishedCount,
  confirmedCount,
  sports,
}: {
  participantCount: number;
  participationCount: number;
  publishedCount: number;
  confirmedCount: number;
  sports: SportSummary[];
}) {
  const total = sports.length;
  const percentage = (value: number) => (total ? (value / total) * 100 : 0);
  const topSports = sports
    .filter((sport) => sport.participantCount > 0)
    .sort((a, b) => b.participantCount - a.participantCount)
    .slice(0, 7);
  const counts = {
    final: 0,
    preliminary: 0,
    "in-progress": 0,
    registration: 0,
    empty: 0,
  };
  for (const sport of sports) {
    const status =
      sport.status === "empty" && sport.registrationOpen
        ? "registration"
        : sport.status;
    counts[status]++;
  }
  const visibleStatuses = statuses.filter(
    ({ key }) => key !== "empty" || counts.empty > 0,
  );
  const metrics = [
    ["Osalejaid nimekirjas", participantCount],
    ["Sooritatud osalusi", participationCount],
    ["Spordialasid kokku", total],
    ["Lõplikud tulemused", `${confirmedCount} / ${total}`],
  ] as const;
  const progress = [
    ["Vähemalt esialgsed tulemused avaldatud", publishedCount],
    ["Lõplikud tulemused kinnitatud", confirmedCount],
  ] as const;

  return (
    <>
      <dl className="event-stat-grid">
        {metrics.map(([label, value]) => (
          <div className="event-stat-card" key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="event-overview-charts">
        <section
          className="event-overview-chart"
          aria-labelledby="event-top-sports"
        >
          <h2 id="event-top-sports">Enim osalejaid kogunud alad</h2>
          <p>Kuni 7 suurima osalejate arvuga ala · osalejaid</p>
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
            <p>Spordialadele pole veel osalejaid registreeritud.</p>
          )}
        </section>
        <section
          className="event-overview-chart"
          aria-labelledby="event-sport-states"
        >
          <h2 id="event-sport-states">Spordialade seis</h2>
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
        </section>
      </div>
    </>
  );
}
