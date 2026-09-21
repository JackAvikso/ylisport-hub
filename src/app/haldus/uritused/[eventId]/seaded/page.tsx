import Image from "next/image";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireEventAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { events } from "@/db/schema";
import { DeleteEventForm, EventSettingsForm } from "./event-settings-form";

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
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">ÜRITUS</span>
          <h1>Üldandmed ja avalik aadress</h1>
          <p>
            Muuda ürituse infot ning laadi välja avaliku tulemuste lehe QR-kood.
          </p>
        </div>
        <Link className="secondary-button" href={`/haldus/uritused/${eventId}`}>
          Tagasi ürituse juurde
        </Link>
      </header>
      {event.status === "finished" ? (
        <p className="form-error">
          Üritus on lõpetatud. Üldandmete muutmiseks ava üritus uuesti.
        </p>
      ) : (
        <EventSettingsForm event={event} />
      )}
      <section className="data-panel qr-panel">
        <div>
          <h2>Avalik aadress</h2>
          <code>/v/{event.publicSlug}</code>
          <p>QR-kood viib vaataja ürituse avalikule tulemuste lehele.</p>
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
      <DeleteEventForm eventId={event.id} eventName={event.name} />
    </>
  );
}
