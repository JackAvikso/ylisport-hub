import { desc } from "drizzle-orm";
import Link from "next/link";
import { getDatabase } from "@/db/client";
import { events } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const eventRows = await getDatabase()
    .select({
      id: events.id,
      name: events.name,
      publicSlug: events.publicSlug,
      location: events.location,
      startsAt: events.startsAt,
      status: events.status,
    })
    .from(events)
    .orderBy(desc(events.startsAt))
    .limit(20);
  return (
    <main className="shell">
      <header className="hero">
        <div>
          <span className="eyebrow">SPORDIARVESTUS</span>
          <h1>Võistluste tulemused</h1>
          <p>
            Vaata esialgseid ja lõplikke tulemusi ning leia enda osalused ID või
            nime järgi.
          </p>
        </div>
        <Link className="secondary-button" href="/login">
          Korraldaja sissepääs
        </Link>
      </header>
      <section>
        <div className="section-heading">
          <div>
            <span className="eyebrow">ÜRITUSED</span>
            <h2>Vali võistlus</h2>
          </div>
        </div>
        <div className="module-grid">
          {eventRows.length === 0 ? (
            <article className="module-card">
              <h3>Üritusi veel ei ole</h3>
              <p>Korraldaja saab esimese ürituse haldusvaates luua.</p>
            </article>
          ) : (
            eventRows.map((event) => (
              <Link
                className="module-card module-link"
                href={`/v/${event.publicSlug}`}
                key={event.id}
              >
                <span className={`state state-${event.status}`}>
                  {event.status === "finished"
                    ? "Lõppenud"
                    : event.status === "active"
                      ? "Toimub"
                      : "Ettevalmistamisel"}
                </span>
                <h2>{event.name}</h2>
                <p>
                  {event.location || "Toimumiskoht määramata"}
                  {event.startsAt
                    ? ` · ${new Intl.DateTimeFormat("et-EE", { dateStyle: "long", timeZone: "Europe/Tallinn" }).format(event.startsAt)}`
                    : ""}
                </p>
                <span>Vaata tulemusi →</span>
              </Link>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
