import { requireSystemAdmin } from "@/auth/session";
import { EventForm } from "./event-form";
import { getDatabase } from "@/db/client";
import { lodgingCatalogs, schoolCatalog } from "@/db/schema";
import { asc } from "drizzle-orm";

import { ensureLodgingCatalog } from "@/lodging/service";

export default async function NewEventPage() {
  await requireSystemAdmin();
  await ensureLodgingCatalog();
  const catalogs = await getDatabase()
    .select({ id: lodgingCatalogs.id, name: lodgingCatalogs.name })
    .from(lodgingCatalogs)
    .orderBy(asc(lodgingCatalogs.name));
  const schools = await getDatabase()
    .select({
      id: schoolCatalog.id,
      fullName: schoolCatalog.fullName,
      shortName: schoolCatalog.shortName,
    })
    .from(schoolCatalog)
    .orderBy(asc(schoolCatalog.fullName));
  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">ÜRITUSED</span>
          <h1>Loo uus üritus</h1>
          <p>
            Üritus koondab osalejad, spordialad, registreeringud ja tulemused.
          </p>
        </div>
      </header>
      <EventForm schools={schools} lodgingCatalogs={catalogs} />
    </>
  );
}
