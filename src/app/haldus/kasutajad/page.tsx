import { asc } from "drizzle-orm";
import { requireSystemAdmin } from "@/auth/session";
import { can } from "@/auth/permissions";
import { getDatabase } from "@/db/client";
import { users } from "@/db/schema";
import { CreateUserForm } from "./create-user-form";
import { UserActions } from "./user-actions";

const rolePermissions = [
  {
    permission: "Ürituse ülevaate vaatamine",
    admin: "Lubatud",
    entrant: "Lubatud",
    representative: "Lubatud",
  },
  {
    permission: "Spordialade lisamine ja põhiandmete muutmine",
    admin: "Lubatud",
    entrant: "Lubatud",
    representative: "Puudub",
  },
  {
    permission: "Spordialade kustutamine ja järjestamine",
    admin: "Lubatud",
    entrant: "Puudub",
    representative: "Puudub",
  },
  {
    permission: "Registreeringute lisamine ja muutmine",
    admin: "Kõik kõrgkoolid",
    entrant: "Kõik kõrgkoolid",
    representative: "Oma kõrgkool",
  },
  {
    permission: "Osalejate nimekirja haldamine",
    admin: "Lubatud",
    entrant: "Ainult vaatamine",
    representative: "Puudub",
  },
  {
    permission: "Registreerimise avamine ja limiidid",
    admin: "Lubatud",
    entrant: "Puudub",
    representative: "Puudub",
  },
  {
    permission: "Tulemuste sisestamine",
    admin: "Lubatud",
    entrant: "Lubatud",
    representative: "Puudub",
  },
  {
    permission: "Tulemuste vaatamine",
    admin: "Kõik tulemused",
    entrant: "Kõik tulemused",
    representative: "Oma kõrgkool",
  },
  {
    permission: "Üldtulemuste ja autasustamise vaatamine",
    admin: "Lubatud",
    entrant: "Lubatud",
    representative: "Puudub",
  },
  {
    permission: "Spordialade tulemuste avaldamine",
    admin: can("admin", "result:publish") ? "Lubatud" : "Puudub",
    entrant: can("entrant", "result:publish") ? "Lubatud" : "Puudub",
    representative: can("representative", "result:publish")
      ? "Lubatud"
      : "Puudub",
  },
  {
    permission: "Kõrgkoolide tulemus- ja aktiivsusarvestuse avaldamine",
    admin: can("admin", "report:publish") ? "Lubatud" : "Puudub",
    entrant: can("entrant", "report:publish") ? "Lubatud" : "Puudub",
    representative: can("representative", "report:publish")
      ? "Lubatud"
      : "Puudub",
  },
  {
    permission: "Majutuse vaatamine",
    admin: can("admin", "lodging:view") ? "Kõik toad" : "Puudub",
    entrant: can("entrant", "lodging:view") ? "Kõik toad" : "Puudub",
    representative: can("representative", "lodging:view")
      ? "Oma kõrgkooli toad"
      : "Puudub",
  },
  {
    permission: "Majutuse muutmine",
    admin: "Kõik toad",
    entrant: "Puudub",
    representative: "Oma kõrgkooli toad",
  },
  {
    permission: "Väärtusliku osaleja valimine",
    admin: "Puudub",
    entrant: "Puudub",
    representative: "Oma kõrgkool",
  },
  {
    permission: "Ürituse üldandmed ja kasutajarollid",
    admin: "Lubatud",
    entrant: "Puudub",
    representative: "Puudub",
  },
  {
    permission: "Auditilogi vaatamine",
    admin: "Lubatud",
    entrant: "Lubatud",
    representative: "Puudub",
  },
  {
    permission: "Ürituse lõpetamine",
    admin: "Lubatud",
    entrant: "Puudub",
    representative: "Puudub",
  },
] as const;

function permissionTone(value: string) {
  if (value === "Puudub") return "none";
  if (value.startsWith("Ainult")) return "view";
  if (value.startsWith("Oma")) return "own";
  return "allowed";
}

export default async function UsersPage() {
  const currentUser = await requireSystemAdmin();
  const userList = await getDatabase()
    .select({
      id: users.id,
      username: users.username,
      status: users.status,
      mustChangePassword: users.mustChangePassword,
      isSystemAdmin: users.isSystemAdmin,
    })
    .from(users)
    .orderBy(asc(users.username));

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">HALDUS</span>
          <h1>Kasutajad</h1>
          <p>
            Loo kontod ajutise parooliga. Ürituse roll määratakse ürituse
            juures.
          </p>
        </div>
      </header>
      <section className="data-panel user-permissions-panel">
        <h2>Ürituse rollide õigused</h2>
        <p>
          Admin tähendab siin ürituse administraatorit. Õigused kehtivad
          kasutajale talle määratud üritusel. Esindaja saab muuta oma kõrgkooli
          registreeringuid ja majutust, kui vastav sisestamine on avatud.
        </p>
        <div className="user-permissions-scroll">
          <table className="user-permissions-table">
            <thead>
              <tr>
                <th scope="col">Tegevus</th>
                <th scope="col">Admin</th>
                <th scope="col">Sisestaja</th>
                <th scope="col">Esindaja</th>
              </tr>
            </thead>
            <tbody>
              {rolePermissions.map((row) => (
                <tr key={row.permission}>
                  <th scope="row">{row.permission}</th>
                  {(["admin", "entrant", "representative"] as const).map(
                    (role) => (
                      <td key={role}>
                        <span
                          className={`user-permission is-${permissionTone(row[role])}`}
                        >
                          {row[role]}
                        </span>
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="user-permissions-note">
          Süsteemiadministraator saab lisaks luua ja hallata süsteemi kasutajaid
          ning pääseb ligi kõigile üritustele.
        </p>
      </section>
      <section className="data-panel user-create-panel">
        <h2>Loo uus konto</h2>
        <CreateUserForm />
      </section>
      <section className="data-panel">
        <h2>Kontod</h2>
        <div className="simple-table" role="table">
          <div
            className="simple-table-row user-table-row simple-table-head"
            role="row"
          >
            <span>Kasutajanimi</span>
            <span>Tüüp</span>
            <span>Olek</span>
            <span>Tegevused</span>
          </div>
          {userList.map((user) => (
            <div
              className="simple-table-row user-table-row"
              role="row"
              key={user.id}
            >
              <strong>{user.username}</strong>
              <span>
                {user.isSystemAdmin
                  ? "Süsteemiadministraator"
                  : "Ürituse kasutaja"}
              </span>
              <span>
                {user.status === "blocked"
                  ? "Blokeeritud"
                  : user.mustChangePassword
                    ? "Ajutine parool"
                    : "Aktiivne"}
              </span>
              <UserActions
                userId={user.id}
                blocked={user.status === "blocked"}
                disabled={user.id === currentUser.id}
              />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
