"use client";

import { DashboardNumber, useDashboardList } from "./dashboard-motion";
import type { getSharedEventOverview } from "@/reports/shared-event-overview";

type Leaders = Awaited<ReturnType<typeof getSharedEventOverview>>["leaders"];
type LeaderGroup = {
  sex: "M" | "N";
  ranks: Record<string, number>;
  rows: Array<{
    participantId: string;
    place: string;
    fullName: string;
    school: string;
    values: number[];
  }>;
};

function LeaderRows({
  rows,
  ranks,
  columns,
}: {
  rows: LeaderGroup["rows"];
  ranks: LeaderGroup["ranks"];
  columns: Array<{ label: string }>;
}) {
  const { rows: shownRows, bind } = useDashboardList(
    rows
      .slice(0, 3)
      .map((row) => ({ ...row, id: row.participantId, rank: row.place })),
    "ranking",
    ranks,
  );
  return (
    <tbody ref={bind}>
      {shownRows.map((row) => (
        <tr
          key={row.participantId}
          data-dashboard-motion-id={row.participantId}
        >
          <td>
            <span
              className="event-podium-place"
              data-place={Number.parseInt(row.place, 10)}
            >
              {row.place}
            </span>
            <span className="event-overview-leader-arrow" data-leader-arrow />
          </td>
          <th scope="row">
            <span
              className="event-overview-leader-person"
              title={row.fullName + " (" + row.school + ")"}
            >
              <span>{row.fullName}</span>
              <span>({row.school})</span>
            </span>
          </th>
          {row.values.map((value, index) => (
            <td key={columns[index].label}>
              <DashboardNumber
                value={value}
                decimals={
                  columns[index].label === "Kokku (p)" && value % 1 !== 0
                    ? 1
                    : 0
                }
              />
            </td>
          ))}
        </tr>
      ))}
      <tr
        className="event-overview-leader-continuation"
        aria-hidden={rows.length <= 3 ? true : undefined}
      >
        <td
          colSpan={columns.length + 2}
          aria-label="Edetabel jätkub jagatud kohaga"
        >
          …
        </td>
      </tr>
    </tbody>
  );
}

function LeaderCard({
  kind,
  titles,
  columns,
  groups,
  empty,
}: {
  kind: "medals" | "activity";
  titles: Record<LeaderGroup["sex"], string>;
  columns: Array<{ label: string; tone?: string }>;
  groups: LeaderGroup[];
  empty: string;
}) {
  return (
    <>
      {groups.map(({ sex, rows, ranks }) => {
        const title = titles[sex];
        return (
          <section
            key={sex}
            className="event-overview-chart event-overview-leader-card"
            data-dashboard-leader-group={`${kind}-${sex.toLowerCase()}`}
          >
            <h2>{title}</h2>
            {rows.length ? (
              <table
                className="event-overview-standings event-overview-leader-table"
                aria-label={title}
              >
                <thead>
                  <tr>
                    <th scope="col">Koht</th>
                    <th scope="col">Osaleja</th>
                    {columns.map(({ label, tone }) => (
                      <th
                        key={label}
                        scope="col"
                        aria-label={tone ? label : undefined}
                      >
                        {tone ? (
                          <svg
                            className="event-overview-medal-trophy"
                            data-tone={tone}
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                          >
                            <title>{label}</title>
                            <path
                              d="M7 3h10v2h4v3a5 5 0 0 1-4.5 5A5 5 0 0 1 13 16v3h4v2H7v-2h4v-3a5 5 0 0 1-3.5-3A5 5 0 0 1 3 8V5h4V3Zm0 4H5v1a3 3 0 0 0 2 2.8V7Zm10 3.8A3 3 0 0 0 19 8V7h-2v3.8Z"
                              fill="currentColor"
                            />
                          </svg>
                        ) : (
                          label
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <LeaderRows rows={rows} ranks={ranks} columns={columns} />
              </table>
            ) : (
              <>
                <p>{empty}</p>
                <div
                  className="event-overview-leader-continuation"
                  aria-hidden="true"
                >
                  …
                </div>
              </>
            )}
          </section>
        );
      })}
    </>
  );
}

export function EventOverviewLeaders({ leaders }: { leaders: Leaders }) {
  const activityLeaders = leaders.activity;
  if (!leaders.medals && !activityLeaders) return null;
  return (
    <div
      className="event-overview-leaders"
      aria-label="Individuaalsed edetabelid"
    >
      {leaders.medals ? (
        <LeaderCard
          kind="medals"
          titles={{
            M: "Medaliarvestuse TOP 3 · Mehed",
            N: "Medaliarvestuse TOP 3 · Naised",
          }}
          columns={[
            { label: "Kuld", tone: "gold" },
            { label: "Hõbe", tone: "silver" },
            { label: "Pronks", tone: "bronze" },
            { label: "Kokku (p)" },
          ]}
          groups={leaders.medals.map(({ sex, rows, ranks }) => ({
            ranks,
            sex,
            rows: rows.map((row) => ({
              ...row,
              values: [row.gold, row.silver, row.bronze, row.points],
            })),
          }))}
          empty="Avaldatud tulemusi veel ei ole."
        />
      ) : null}
      {activityLeaders ? (
        <LeaderCard
          kind="activity"
          titles={{
            M: "Aktiivsuse TOP 3 · Mehed",
            N: "Aktiivsuse TOP 3 · Naised",
          }}
          columns={[{ label: "Osalusi" }]}
          groups={activityLeaders.map(({ sex, rows, ranks }) => ({
            ranks,
            sex,
            rows: rows.map((row) => ({ ...row, values: [row.total] })),
          }))}
          empty="Avaldatud osalusi veel ei ole."
        />
      ) : null}
    </div>
  );
}
