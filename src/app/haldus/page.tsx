import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { requireCurrentUser } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { events, eventUsers } from "@/db/schema";

const eventDateFormatter = new Intl.DateTimeFormat("et-EE", {
  dateStyle: "long",
  timeZone: "Europe/Tallinn",
});

function eventDate(startsAt: Date | null, endsAt: Date | null) {
  if (!startsAt) return "Kuupäev määramata";
  const firstDay = eventDateFormatter.format(startsAt);
  const lastDay = endsAt ? eventDateFormatter.format(endsAt) : null;
  return lastDay && lastDay !== firstDay
    ? `${firstDay} – ${lastDay}`
    : firstDay;
}

export default async function ManagementHomePage() {
  const user = await requireCurrentUser();
  const db = getDatabase();
  const eventList = user.isSystemAdmin
    ? await db.select().from(events).orderBy(desc(events.createdAt))
    : await db
        .select({
          id: events.id,
          name: events.name,
          startsAt: events.startsAt,
          endsAt: events.endsAt,
          status: events.status,
          createdAt: events.createdAt,
          role: eventUsers.role,
        })
        .from(events)
        .innerJoin(eventUsers, eq(eventUsers.eventId, events.id))
        .where(eq(eventUsers.userId, user.id))
        .orderBy(desc(events.createdAt));

  return (
    <div
      className={`management-home${!user.isSystemAdmin && eventList.some((event) => "role" in event && event.role === "representative") ? " management-home--representative" : ""}`}
    >
      <div className="management-home-inner">
        <header className="page-header management-home-header">
          <div>
            <h1>Üritused</h1>
            <p>Vali olemasolev üritus või loo uus võistluskeskkond.</p>
          </div>
          {user.isSystemAdmin ? (
            <Link
              className="primary-button create-event-button"
              href="/haldus/uritused/uus"
            >
              Hakkame asju ajama
            </Link>
          ) : null}
        </header>

        <section className="management-home-events" aria-label="Ürituste valik">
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
                    <small>{eventDate(event.startsAt, event.endsAt)}</small>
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
      </div>
    </div>
  );
}
