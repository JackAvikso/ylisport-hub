import { asc } from "drizzle-orm";
import { requireSystemAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { schoolCatalog } from "@/db/schema";
import { SchoolForm } from "./school-form";

export default async function SchoolsPage() {
  await requireSystemAdmin();
  const schools = await getDatabase()
    .select()
    .from(schoolCatalog)
    .orderBy(asc(schoolCatalog.fullName));
  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">ALUSNIMEKIRI</span>
          <h1>Kõrgkoolid</h1>
        </div>
      </header>
      <section className="data-panel">
        <h2>Lisa kõrgkool</h2>
        <SchoolForm />
      </section>
      <section className="data-panel">
        <h2>Alusnimekiri</h2>
        <div className="school-catalog-list">
          {schools.map((school) => (
            <SchoolForm key={school.id} school={school} />
          ))}
        </div>
      </section>
    </>
  );
}
