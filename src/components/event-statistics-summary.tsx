"use client";

import { DashboardNumber, useDashboardList } from "./dashboard-motion";
import { useEffect, useRef } from "react";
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
    .slice(0, detailedCards ? 3 : 7);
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
    ["Osalejaid", participantCount],
    ["Sooritatud osalusi", participationCount],
    detailedCards
      ? ["Populaarseimad alad", null]
      : ["Spordialasid kokku", total],
    [
      detailedCards ? "Avaldatud tulemusi" : "Lõplikud tulemused",
      detailedCards
        ? `${publishedPercentage}%`
        : `${confirmedCount} / ${total}`,
    ],
  ] as const;
  const details = {
    Osalejaid: [
      ["Mehi", breakdown.men.participantCount],
      ["Naisi", breakdown.women.participantCount],
    ],
    "Sooritatud osalusi": [
      ["Meestel keskmiselt", breakdown.men.average],
      ["Naistel keskmiselt", breakdown.women.average],
    ],
  } as const;
  const { rows: shownSports, bind: bindSports } = useDashboardList(
    topSports,
    "ranking",
  );
  const progressBar = useRef<HTMLDivElement>(null);
  const oldPercentage = useRef(publishedPercentage);
  const shine = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (publishedPercentage === 100 && oldPercentage.current !== 100) {
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        shine.current?.animate(
          [
            { opacity: 1, transform: "translateX(-100%)" },
            { opacity: 1, transform: "translateX(100%)" },
          ],
          { duration: 1500, delay: 500, easing: "ease-in-out" },
        );
      }
      progressBar.current?.animate(
        [
          { filter: "brightness(1)" },
          { filter: "brightness(1.7)" },
          { filter: "brightness(1)" },
        ],
        {
          duration: 1800,
          easing: "ease-in-out",
        },
      );
    }
    oldPercentage.current = publishedPercentage;
  }, [publishedPercentage]);
  const popularSports = shownSports.length ? (
    <ol className="event-overview-sport-bars" ref={bindSports}>
      {shownSports.map((sport) => (
        <li key={sport.id} data-dashboard-motion-id={sport.id}>
          <span>{sport.name}</span>
          <span aria-hidden="true" className="event-overview-bar-track">
            <span
              style={{
                transform: `scaleX(${sport.participantCount / shownSports[0].participantCount})`,
              }}
            />
          </span>
          <strong>
            <DashboardNumber value={sport.participantCount} />
          </strong>
        </li>
      ))}
    </ol>
  ) : (
    <p>Spordialade tulemusi veel ei ole</p>
  );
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
        {metrics.map(([label, value]) => {
          const breakdownRows =
            label === "Osalejaid" || label === "Sooritatud osalusi"
              ? details[label]
              : null;
          return (
            <div
              className={
                value === null
                  ? "event-stat-card event-stat-popular-sports"
                  : "event-stat-card"
              }
              key={label}
            >
              <dt>{label}</dt>
              <dd>
                {value === null ? (
                  popularSports
                ) : (
                  <span className="event-stat-value">
                    {detailedCards &&
                    (typeof value === "number" ||
                      label === "Avaldatud tulemusi") ? (
                      <DashboardNumber
                        value={
                          typeof value === "number"
                            ? value
                            : publishedPercentage
                        }
                        suffix={label === "Avaldatud tulemusi" ? "%" : ""}
                      />
                    ) : (
                      value
                    )}
                  </span>
                )}
                {detailedCards && breakdownRows ? (
                  <span className="event-stat-breakdown">
                    {breakdownRows.map(([name, count]) => (
                      <span key={name}>
                        <span>{name}</span>{" "}
                        <strong>
                          <DashboardNumber
                            value={count}
                            decimals={label === "Sooritatud osalusi" ? 2 : 0}
                          />
                        </strong>
                      </span>
                    ))}
                  </span>
                ) : null}
                {label === "Avaldatud tulemusi" ? (
                  <span className="event-stat-breakdown event-publication-breakdown">
                    <span>
                      <span>Avaldatud</span>
                      <strong>
                        <DashboardNumber value={preliminaryOrFinal} />/
                        <DashboardNumber value={total} />
                      </strong>
                    </span>
                    <span>
                      <span>Sisestamisel</span>
                      <strong>
                        <DashboardNumber value={counts["in-progress"]} />
                      </strong>
                    </span>
                    <span className="event-publication-missing">
                      <span>Puudu</span>{" "}
                      <strong>
                        <DashboardNumber value={counts.empty} />
                      </strong>
                    </span>
                  </span>
                ) : null}
                {label === "Avaldatud tulemusi" ? (
                  <div
                    className="event-publication-progress dashboard-animated-progress"
                    ref={progressBar}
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
                      style={{
                        transform: `scaleX(${percentage(preliminaryOrFinal) / 100})`,
                      }}
                    />
                    <span
                      className="is-preliminary"
                      style={{
                        transform: `translateX(${percentage(preliminaryOrFinal)}%) scaleX(${percentage(counts["in-progress"]) / 100})`,
                      }}
                    />
                    <span
                      className="is-empty"
                      style={{
                        transform: `translateX(${percentage(preliminaryOrFinal + counts["in-progress"])}%) scaleX(${percentage(counts.empty) / 100})`,
                      }}
                    />
                    <div
                      className="dashboard-progress-shine"
                      ref={shine}
                      aria-hidden="true"
                    />
                  </div>
                ) : null}
              </dd>
            </div>
          );
        })}
      </dl>
      {!detailedCards ? (
        <div className="event-overview-charts">
          <section
            className="event-overview-chart"
            aria-labelledby="event-top-sports"
          >
            <h2 id="event-top-sports">Populaarseimad alad</h2>
            {popularSports}
          </section>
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
        </div>
      ) : null}
    </>
  );
}
