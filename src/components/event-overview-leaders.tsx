import type { getSharedEventOverview } from "@/reports/shared-event-overview";

type Leaders = Awaited<ReturnType<typeof getSharedEventOverview>>["leaders"];
type LeaderGroup = {
  sex: "M" | "N";
  rows: Array<{
    participantId: string;
    place: string;
    fullName: string;
    school: string;
    values: number[];
  }>;
};

function LeaderCard({
  title,
  columns,
  groups,
  empty,
}: {
  title: string;
  columns: Array<{ label: string; tone?: string }>;
  groups: LeaderGroup[];
  empty: string;
}) {
  return (
    <>
      {groups.map(({ sex, rows }) => {
        const label = sex === "M" ? "Mehed" : "Naised";
        return (
          <section
            key={sex}
            className="event-overview-chart event-overview-leader-card"
          >
            <h2>
              {title} · {label}
            </h2>
            {rows.length ? (
              <table
                className="event-overview-standings event-overview-leader-table"
                aria-label={title + " · " + label}
              >
                <thead>
                  <tr>
                    <th scope="col">Koht</th>
                    <th scope="col">Osaleja</th>
                    {columns.map(({ label, tone }) => (
                      <th key={label} scope="col">
                        {tone ? (
                          <span
                            className="event-overview-medal-dot"
                            data-tone={tone}
                            aria-hidden="true"
                          />
                        ) : null}
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 3).map((row) => (
                    <tr key={row.participantId}>
                      <td>
                        <span
                          className="event-podium-place"
                          data-place={Number.parseInt(row.place, 10)}
                        >
                          {row.place}
                        </span>
                      </td>
                      <th scope="row">
                        {row.fullName} ({row.school})
                      </th>
                      {row.values.map((value, index) => (
                        <td key={columns[index].label}>{value}</td>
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
  if (!leaders.medals && !leaders.activity) return null;
  return (
    <div
      className="event-overview-leaders"
      aria-label="Individuaalsed edetabelid"
    >
      {leaders.medals ? (
        <LeaderCard
          title="Medaliarvestuse TOP 3"
          columns={[
            { label: "Kuld", tone: "gold" },
            { label: "Hõbe", tone: "silver" },
            { label: "Pronks", tone: "bronze" },
            { label: "Kokku (p)" },
          ]}
          groups={leaders.medals.map(({ sex, rows }) => ({
            sex,
            rows: rows.map((row) => ({
              ...row,
              values: [row.gold, row.silver, row.bronze, row.points],
            })),
          }))}
          empty="Avaldatud tulemusi veel ei ole."
        />
      ) : null}
      {leaders.activity ? (
        <LeaderCard
          title="Aktiivsuse TOP 3"
          columns={[{ label: "Osalusi" }]}
          groups={leaders.activity.map(({ sex, rows }) => ({
            sex,
            rows: rows.map((row) => ({ ...row, values: [row.total] })),
          }))}
          empty="Avaldatud osalusi veel ei ole."
        />
      ) : null}
    </div>
  );
}
