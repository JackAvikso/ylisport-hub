import { RegistrationPrintDialog } from "./print-dialog";
import {
  getIndividualRegistrations,
  getTeamRegistrations,
} from "@/registration/share-service";

export type SharedRegistrationSport = {
  sportId: string;
  sportName: string;
  form: "team" | "individual";
  eventName: string;
};

export async function SharedRegistrationView({
  sport,
}: {
  sport: SharedRegistrationSport;
}) {
  const teams =
    sport.form === "team" ? await getTeamRegistrations(sport.sportId) : [];
  const individuals =
    sport.form === "individual"
      ? await getIndividualRegistrations(sport.sportId)
      : [];

  return (
    <main className="shared-registrations-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">REGISTREERINGUD · {sport.eventName}</span>
          <h1>{sport.sportName}</h1>
          <p>
            {sport.form === "team"
              ? `${teams.length} võistkonda`
              : `${individuals.length} osalejat`}
            {" · Nimekiri uueneb lehe avamisel."}
          </p>
        </div>
        <RegistrationPrintDialog sportId={sport.sportId} />
      </header>
      <section className="data-panel">
        {teams.length || individuals.length ? (
          <div className="registration-overview-scroll">
            <table className="registration-overview-table shared-registrations-table">
              <thead>
                <tr>
                  {sport.form === "team" ? (
                    <>
                      <th>Võistkonna nimi</th>
                      <th>Liikme nr</th>
                    </>
                  ) : null}
                  <th>Osaleja ID</th>
                  <th>Osaleja nimi</th>
                  <th>Sugu</th>
                  <th>Kõrgkool</th>
                </tr>
              </thead>
              <tbody>
                {sport.form === "team"
                  ? teams.flatMap((team) =>
                      (team.members.length ? team.members : [null]).map(
                        (member, index) => (
                          <tr key={`${team.id}-${index}`}>
                            <td>{team.name}</td>
                            <td>{member?.order ?? ""}</td>
                            <td>{member?.externalId ?? ""}</td>
                            <td>{member?.name ?? ""}</td>
                            <td>{member?.sex ?? ""}</td>
                            <td>{member?.institution ?? ""}</td>
                          </tr>
                        ),
                      ),
                    )
                  : individuals.map((person, index) => (
                      <tr key={`${person.externalId ?? ""}-${index}`}>
                        <td>{person.externalId ?? ""}</td>
                        <td>{person.name ?? ""}</td>
                        <td>{person.sex ?? ""}</td>
                        <td>{person.institution ?? ""}</td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-state">Registreeringuid veel ei ole.</p>
        )}
      </section>
    </main>
  );
}
