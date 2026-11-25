import Image from "next/image";
import { asc, eq, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireEventAdminView } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  events,
  lodgingCatalogs,
  lodgingGuests,
  institutions,
  lodgingBookings,
  lodgingSchools,
  participants,
  representativeAssignments,
  schoolCatalog,
  users,
} from "@/db/schema";
import {
  ActivityMinimumForm,
  DeleteEventForm,
  EventSettingsForm,
} from "./event-settings-form";
import { CopyPublicLink } from "./copy-public-link";
import { EventStatusControls } from "../event-status-controls";
import { EventSchoolsForm } from "./event-schools-form";

export default async function EventSettingsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const access = await requireEventAdminView(eventId);
  const [event] = await getDatabase()
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event) notFound();
  const dashboardPath = `/dashboard/${encodeURIComponent(event.publicSlug)}`;
  const qrPath = `/api/public/${encodeURIComponent(event.publicSlug)}/qr`;
  const [assignedGuest] = await getDatabase()
    .select({ roomId: lodgingGuests.roomId })
    .from(lodgingGuests)
    .where(eq(lodgingGuests.eventId, eventId))
    .limit(1);
  const catalogs = await getDatabase()
    .select({ id: lodgingCatalogs.id, name: lodgingCatalogs.name })
    .from(lodgingCatalogs)
    .orderBy(asc(lodgingCatalogs.name));
  const [
    schools,
    selectedSchools,
    eventLodgingSchools,
    participantCounts,
    representatives,
    bookingCounts,
  ] = await Promise.all([
    getDatabase()
      .select({
        id: schoolCatalog.id,
        fullName: schoolCatalog.fullName,
        shortName: schoolCatalog.shortName,
      })
      .from(schoolCatalog)
      .orderBy(asc(schoolCatalog.fullName)),
    getDatabase()
      .select({
        id: institutions.id,
        schoolId: institutions.schoolId,
        name: institutions.name,
        shortName: institutions.shortName,
      })
      .from(institutions)
      .where(eq(institutions.eventId, eventId)),
    getDatabase()
      .select({ id: lodgingSchools.id, schoolId: lodgingSchools.schoolId })
      .from(lodgingSchools)
      .where(eq(lodgingSchools.eventId, eventId)),
    getDatabase()
      .select({
        institutionId: participants.institutionId,
        total: sql<number>`count(*)::int`,
      })
      .from(participants)
      .where(eq(participants.eventId, eventId))
      .groupBy(participants.institutionId),
    getDatabase()
      .select({
        institutionId: representativeAssignments.institutionId,
        username: users.username,
      })
      .from(representativeAssignments)
      .innerJoin(users, eq(users.id, representativeAssignments.userId))
      .where(eq(representativeAssignments.eventId, eventId)),
    getDatabase()
      .select({
        lodgingSchoolId: lodgingBookings.lodgingSchoolId,
        total: sql<number>`count(*)::int`,
      })
      .from(lodgingBookings)
      .where(eq(lodgingBookings.eventId, eventId))
      .groupBy(lodgingBookings.lodgingSchoolId),
  ]);
  return (
    <div className="event-settings-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">ÜRITUS</span>
          <h1>Üldandmed ja avalik aadress</h1>
          <p>
            Muuda ürituse infot ning laadi välja avaliku tulemuste lehe QR-kood.
          </p>
        </div>
      </header>
      {access.role === "director" ? (
        <section className="data-panel">
          <h2>{event.name}</h2>
          <p>{event.description}</p>
          <p>{event.location}</p>
          <p>
            Algus:{" "}
            {event.startsAt?.toLocaleString("et-EE", {
              timeZone: "Europe/Tallinn",
              hourCycle: "h23",
            })}{" "}
            · Lõpp:{" "}
            {event.endsAt?.toLocaleString("et-EE", {
              timeZone: "Europe/Tallinn",
              hourCycle: "h23",
            })}
          </p>
        </section>
      ) : event.status === "finished" ? (
        <p className="form-error">
          Üritus on lõpetatud. Üldandmete muutmiseks ava üritus uuesti.
        </p>
      ) : (
        <EventSettingsForm
          event={event}
          lodgingCatalogs={catalogs}
          hasLodgingGuests={Boolean(assignedGuest)}
        />
      )}
      <section className="data-panel">
        <h2>Ürituse kõrgkoolid</h2>
        <p>
          Vali alusnimekirjast koolid, kelle osalejaid, esindajaid ja majutust
          sellel üritusel haldad.
        </p>
        {access.role === "director" ? null : event.status === "finished" ? (
          <p>Lõpetatud ürituse kõrgkoole ei saa muuta.</p>
        ) : (
          <EventSchoolsForm
            eventId={eventId}
            schools={schools}
            selectedIds={selectedSchools.flatMap((row) =>
              row.schoolId ? [row.schoolId] : [],
            )}
          />
        )}
        <div className="event-school-cards">
          {selectedSchools.map((school) => {
            const lodgingSchool = eventLodgingSchools.find(
              (row) => row.schoolId === school.schoolId,
            );
            const representativeNames = representatives
              .filter((row) => row.institutionId === school.id)
              .map((row) => row.username);
            return (
              <article className="event-school-card" key={school.id}>
                <h3 title={school.name}>{school.shortName}</h3>
                <p>
                  Osalejaid:{" "}
                  {participantCounts.find(
                    (row) => row.institutionId === school.id,
                  )?.total ?? 0}{" "}
                  · Majutuskohti:{" "}
                  {bookingCounts.find(
                    (row) => row.lodgingSchoolId === lodgingSchool?.id,
                  )?.total ?? 0}
                </p>
                <p>
                  Esindajad:{" "}
                  {representativeNames.length
                    ? representativeNames.join(", ")
                    : "määramata"}
                </p>
              </article>
            );
          })}
        </div>
      </section>
      <section className="data-panel activity-minimum-panel">
        <h2>Aktiivsusarvestus</h2>
        <p>
          Määra, mitu osalejat peab kõrgkoolil vähemalt olema, et ta kuuluks
          aktiivsusarvestusse. Väiksema osalejate arvuga koolid kuvatakse
          eraldi.
        </p>
        {access.role === "director" || event.status === "finished" ? (
          <p>
            Aktiivsusarvestuse minimaalne osalejate arv:{" "}
            <strong>{event.activityMinimumParticipants}</strong>
          </p>
        ) : (
          <ActivityMinimumForm event={event} />
        )}
      </section>
      <section className="data-panel qr-panel">
        <div>
          <h2>Avalik aadress</h2>
          <p>
            <strong>Lühilink aktiivse ürituse tulemustele</strong>
          </p>
          <div className="organizer-link-cell">
            <code>/tulemused</code>
            <CopyPublicLink path="/tulemused" />
          </div>
          <p>
            <strong>Avalik dashboard</strong>
          </p>
          <div className="organizer-link-cell">
            {event.status === "draft" ? (
              <code>{dashboardPath}</code>
            ) : (
              <a href={dashboardPath} aria-label="Ava avalik dashboard">
                <code>{dashboardPath}</code>
              </a>
            )}
            <CopyPublicLink path={dashboardPath} />
          </div>
          {event.status === "draft" ? (
            <p>Avalik dashboard avaneb pärast ürituse avamist.</p>
          ) : null}
          <div className="report-actions">
            <a
              className="primary-button"
              href={`${qrPath}/png?target=results&v=2`}
              download
            >
              Laadi QR-kood PNG-na
            </a>
            <a
              className="secondary-button"
              href={`${qrPath}/pdf?target=results&v=2`}
              download
            >
              Laadi QR-kood PDF-ina
            </a>
          </div>
        </div>
        <Image
          src={`${qrPath}/png?target=results&v=2`}
          alt="Avalike tulemuste QR-kood"
          width={240}
          height={240}
          unoptimized
        />
      </section>
      {access.role === "admin" && (
        <EventStatusControls eventId={event.id} status={event.status} />
      )}
      {event.status === "finished" ? (
        <p>
          <a
            className="primary-button"
            href={`/api/events/${event.id}/final-package/pdf`}
          >
            Laadi lõplik PDF-pakett
          </a>
        </p>
      ) : null}
      {access.role === "admin" && (
        <DeleteEventForm eventId={event.id} eventName={event.name} />
      )}
    </div>
  );
}
