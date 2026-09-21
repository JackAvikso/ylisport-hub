import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { requireCurrentUser } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { events, eventUsers } from "@/db/schema";

export default async function ManagementHomePage() {
  const user = await requireCurrentUser();
  const db = getDatabase();
  const eventList = user.isSystemAdmin
    ? await db.select().from(events).orderBy(desc(events.createdAt))
    : await db
        .select({
          id: events.id,
          name: events.name,
          location: events.location,
          status: events.status,
          createdAt: events.createdAt,
        })
        .from(events)
        .innerJoin(eventUsers, eq(eventUsers.eventId, events.id))
        .where(eq(eventUsers.userId, user.id))
        .orderBy(desc(events.createdAt));

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">TÖÖLAUD</span>
          <h1>Üritused</h1>
          <p>Vali olemasolev üritus või loo uus võistluskeskkond.</p>
        </div>
        {user.isSystemAdmin ? (
          <Link className="primary-button" href="/haldus/uritused/uus">
            Loo üritus
          </Link>
        ) : null}
      </header>

      <section className="data-panel">
        {eventList.length === 0 ? (
          <div className="empty-state">
            <h2>Ühtegi üritust ei ole veel loodud</h2>
            <p>Alusta ürituse nimest, kuupäevadest ja toimumiskohast.</p>
          </div>
        ) : (
          <div className="event-list">
            {eventList.map((event) => (
              <Link href={`/haldus/uritused/${event.id}`} key={event.id}>
                <span>
                  <strong>{event.name}</strong>
                  <small>{event.location || "Toimumiskoht määramata"}</small>
                </span>
                <span className={`state state-${event.status}`}>
                  {event.status === "draft"
                    ? "Ettevalmistamisel"
                    : event.status === "active"
                      ? "Aktiivne"
                      : "Lõpetatud"}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
