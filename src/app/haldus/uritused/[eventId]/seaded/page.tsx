import Image from "next/image";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireEventAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { events } from "@/db/schema";
import {
  ActivityMinimumForm,
  DeleteEventForm,
  EventSettingsForm,
} from "./event-settings-form";
import { CopyPublicLink } from "./copy-public-link";
import { EventStatusControls } from "../event-status-controls";

export default async function EventSettingsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  await requireEventAdmin(eventId);
  const [event] = await getDatabase()
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event) notFound();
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
      {event.status === "finished" ? (
        <p className="form-error">
          Üritus on lõpetatud. Üldandmete muutmiseks ava üritus uuesti.
        </p>
      ) : (
        <EventSettingsForm event={event} />
      )}
      <section className="data-panel activity-minimum-panel">
        <h2>Aktiivsusarvestus</h2>
        <p>
          Määra, mitu osalejat peab kõrgkoolil vähemalt olema, et ta kuuluks
          aktiivsusarvestusse. Väiksema osalejate arvuga koolid kuvatakse
          eraldi.
        </p>
        {event.status === "finished" ? (
          <p>
            Minimaalne osalejate arv:{" "}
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
            See aadress avab aktiivse ürituse; kui aktiivset pole, viimati
            alanud ürituse. Selle ürituse püsiv link ja QR-kood:
          </p>
          <div className="organizer-link-cell">
            <code>/v/{event.publicSlug}</code>
            <CopyPublicLink path={`/v/${event.publicSlug}`} />
          </div>
          <div className="report-actions">
            <a
              className="primary-button"
              href={`/api/public/${event.publicSlug}/qr/png`}
              download
            >
              Laadi QR-kood PNG-na
            </a>
            <a
              className="secondary-button"
              href={`/api/public/${event.publicSlug}/qr/pdf`}
              download
            >
              Laadi QR-kood PDF-ina
            </a>
          </div>
        </div>
        <Image
          src={`/api/public/${event.publicSlug}/qr/png`}
          alt="Ürituse avaliku aadressi QR-kood"
          width={240}
          height={240}
          unoptimized
        />
      </section>
      <EventStatusControls
        eventId={event.id}
        finished={event.status === "finished"}
      />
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
      <DeleteEventForm eventId={event.id} eventName={event.name} />
    </div>
  );
}
