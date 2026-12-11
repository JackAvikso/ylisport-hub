import { SchoolName } from "./school-name";
import type { MedalLeader } from "@/reports/medal-ranking";
import type { rankActivityWinners } from "@/awards/service";
export function MedalLeaderboard({
  leaders,
  logoOnly = false,
  inlineNote = false,
}: {
  leaders: Record<"M" | "N", MedalLeader[]>;
  logoOnly?: boolean;
  inlineNote?: boolean;
}) {
  const note = (
    <p className="form-note">
      Arvestus põhineb avaldatud spordialade esikolmikutel. Esikoht annab 3p,
      teine koht 2p, kolmas 1p. See arvestus on informatiivne ja selle alusel
      eraldi ei autasustata.
    </p>
  );

  return (
    <div className="medal-leaderboard">
      {inlineNote ? null : note}
      <div
        className={
          inlineNote
            ? "medal-leader-grid medal-leader-grid-with-intro"
            : "medal-leader-grid"
        }
      >
        {(["M", "N"] as const).map((sex) => (
          <section key={sex}>
            {inlineNote && sex === "M" ? (
              <div className="medal-leader-intro">
                <h2>Mehed · TOP 10</h2>
                {note}
              </div>
            ) : (
              <h2>{sex === "M" ? "Mehed · TOP 10" : "Naised · TOP 10"}</h2>
            )}
            {leaders[sex].length ? (
              <div className="award-table-wrap">
                <table className="award-table medal-leader-table">
                  <thead>
                    <tr>
                      <th scope="col">Koht</th>
                      <th scope="col">ID</th>
                      <th scope="col">Nimi</th>
                      <th scope="col">Kõrgkool</th>
                      <th scope="col">Kuld</th>
                      <th scope="col">Hõbe</th>
                      <th scope="col">Pronks</th>
                      <th scope="col">Punktid</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaders[sex].map((leader) => (
                      <tr key={leader.participantId}>
                        <td>{leader.place}</td>
                        <td>{leader.externalId}</td>
                        <td>{leader.fullName}</td>
                        <td>
                          <SchoolName
                            name={leader.institutionName}
                            logoOnly={logoOnly}
                            fullNameFallback
                          />
                        </td>
                        <td>{leader.gold}</td>
                        <td>{leader.silver}</td>
                        <td>{leader.bronze}</td>
                        <td>
                          <strong>{leader.points}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="empty-row">Medaleid ei ole veel avaldatud.</p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
export function ActivityLeaderboard({
  leaders,
  logoOnly = false,
  showNote = true,
}: {
  leaders: Record<"M" | "N", ReturnType<typeof rankActivityWinners>>;
  logoOnly?: boolean;
  showNote?: boolean;
}) {
  return (
    <div className="public-activity-top">
      {showNote ? (
        <p className="form-note">
          Järjestus põhineb avaldatud spordialade osaluste arvul. Osalus jõuab
          aktiivsusarvestusse kui on vähemalt esialgsed tulemused avaldatud.
        </p>
      ) : null}
      <div className="activity-winner-grid">
        {(["M", "N"] as const).map((sex) => (
          <section key={sex}>
            <h2>{sex === "M" ? "Mehed · TOP 10" : "Naised · TOP 10"}</h2>
            {leaders[sex].length ? (
              <div className="award-table-wrap">
                <table className="award-table">
                  <thead>
                    <tr>
                      <th>Koht</th>
                      <th>ID</th>
                      <th>Nimi</th>
                      <th>Kõrgkool</th>
                      <th>Osalusi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaders[sex].map((participant) => (
                      <tr key={participant.participantId}>
                        <td>{participant.place}</td>
                        <td>{participant.externalId}</td>
                        <td>{participant.fullName}</td>
                        <td>
                          <SchoolName
                            name={participant.institutionName}
                            logoOnly={logoOnly}
                            fullNameFallback
                          />
                        </td>
                        <td>
                          <strong>{participant.total}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="empty-row">Osalusi ei ole.</p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
