import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { sports } from "@/db/schema";
import { deleteSportAction } from "../actions";

export default async function SportPage({ params }: { params: Promise<{ eventId: string; sportId: string }> }) {
  const { eventId, sportId } = await params;
  const access = await requireEventAccess(eventId);
  const [sport] = await getDatabase().select().from(sports).where(and(eq(sports.id, sportId), eq(sports.eventId, eventId))).limit(1);
  if (!sport) notFound();
  return <>
    <header className="page-header"><div><span className="eyebrow">SPORDIALA {sport.displayOrder}</span><h1>{sport.name}</h1><p>{new Intl.DateTimeFormat("et-EE", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Tallinn" }).format(sport.startsAt)}</p></div></header>
    <section className="data-panel settings-grid"><div><span>Sooarvestus</span><strong>{sport.sexMode === "mixed" ? "Ühisarvestus – M ja N koos" : "Mehed ja naised eraldi"}</strong></div><div><span>Vorm</span><strong>{sport.form === "individual" ? "Individuaal" : `Võistkond, 2–${sport.teamMaxSize} liiget`}</strong></div><div><span>Tulemuse tüüp</span><strong>{sport.resultType}</strong></div><div><span>Paremusarvestus</span><strong>{sport.includeInPerformance ? "Jah" : "Ei"}</strong></div><div><span>Esindajale avatud</span><strong>{sport.openToRepresentatives ? "Jah" : "Ei"}</strong></div><div><span>Põhiseaded</span><strong>{sport.settingsLocked ? "Lukustatud" : "Muudetavad kuni esimese osaluseni"}</strong></div></section>
    {access.role === "admin" ? <section className="danger-zone"><h2>Kustuta spordiala</h2><p>Kustutamine eemaldab ka kõik ala registreeringud ja tulemused ning seda ei saa tagasi võtta.</p><form action={deleteSportAction}><input name="eventId" type="hidden" value={eventId} /><input name="sportId" type="hidden" value={sportId} /><label>Kinnitamiseks kirjuta „{sport.name}“<input name="confirmation" required /></label><button className="danger-button" type="submit">Kustuta spordiala</button></form></section> : null}
  </>;
}

