import { asc } from "drizzle-orm";
import { requireSystemAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { users } from "@/db/schema";
import { CreateUserForm } from "./create-user-form";

export default async function UsersPage() {
  await requireSystemAdmin();
  const userList = await getDatabase()
    .select({ id: users.id, username: users.username, status: users.status, mustChangePassword: users.mustChangePassword, isSystemAdmin: users.isSystemAdmin })
    .from(users)
    .orderBy(asc(users.username));

  return (
    <>
      <header className="page-header"><div><span className="eyebrow">HALDUS</span><h1>Kasutajad</h1><p>Loo kontod ajutise parooliga. Ürituse roll määratakse ürituse juures.</p></div></header>
      <section className="data-panel user-create-panel"><h2>Loo uus konto</h2><CreateUserForm /></section>
      <section className="data-panel"><h2>Kontod</h2><div className="simple-table" role="table">
        <div className="simple-table-row simple-table-head" role="row"><span>Kasutajanimi</span><span>Tüüp</span><span>Olek</span></div>
        {userList.map((user) => <div className="simple-table-row" role="row" key={user.id}><strong>{user.username}</strong><span>{user.isSystemAdmin ? "Süsteemiadministraator" : "Ürituse kasutaja"}</span><span>{user.status === "blocked" ? "Blokeeritud" : user.mustChangePassword ? "Ajutine parool" : "Aktiivne"}</span></div>)}
      </div></section>
    </>
  );
}

