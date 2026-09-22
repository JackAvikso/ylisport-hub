import Link from "next/link";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { events } from "@/db/schema";
import { toggleEventRegistrationAction } from "./spordialad/actions";
import { EventStatusControls } from "./event-status-controls";

export default async function EventPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const access = await requireEventAccess(eventId);
  const [event] = await getDatabase()
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event) notFound();

  const modules =
    access.role === "representative"
      ? [
          [
            "Minu registreeringud",
            "Registreeri oma kõrgkooli võistkonnad ja individuaalosalejad ning jälgi limiite.",
            `/haldus/uritused/${event.id}/registreerimine`,
          ],
          [
            "Majutus",
            "Majutuse funktsionaalsus on loomisel.",
            `/haldus/uritused/${event.id}/majutus`,
          ],
        ]
      : [
          [
            "Osalejate haldus",
            "Impordi ja halda ürituse osalejaid.",
            `/haldus/uritused/${event.id}/osalejad`,
          ],
          [
            "Spordialade lisamine",
            "Loo alad, ajakava ja arvestusreeglid.",
            `/haldus/uritused/${event.id}/spordialad`,
          ],
          [
            "Eelregistreerimine",
            "Registreeri võistkonnad ja individuaalosalejad ning jälgi limiite.",
            `/haldus/uritused/${event.id}/registreerimine`,
          ],
          [
            "Esindaja vaade",
            "Vaata kõrgkoolide esindajate registreeringuid ja kasutatud mahte.",
            `/haldus/uritused/${event.id}/esindaja-vaade`,
          ],
          [
            "Tulemuste lisamine",
            "Sisesta ning avalda spordialade tulemusi.",
            `/haldus/uritused/${event.id}/tulemused`,
          ],
          [
            "Üldtulemused",
            "Paremus- ja aktiivsusarvestus ning eksport.",
            `/haldus/uritused/${event.id}/aruanded`,
          ],
          [
            "Autasustamine",
            "Vaata avaldatud alade esikolmikuid ja kõige aktiivsemaid osalejaid.",
            `/haldus/uritused/${event.id}/autasustamine`,
          ],
          ...(access.role === "admin"
            ? [
                [
                  "Ürituse üldandmed",
                  "Muuda ürituse infot, avalikku aadressi ja logo ning laadi QR-kood.",
                  `/haldus/uritused/${event.id}/seaded`,
                ],
                [
                  "Ürituse kasutajate haldus",
                  "Määra ürituse administraatorid, sisestajad ja kõrgkoolide esindajad.",
                  `/haldus/uritused/${event.id}/kasutajad`,
                ],
                [
                  "Majutus",
                  "Majutuse funktsionaalsus on loomisel.",
                  `/haldus/uritused/${event.id}/majutus`,
                ],
                [
                  "Auditilogi",
                  "Vaata ürituse kriitiliste muudatuste ajalugu.",
                  `/haldus/uritused/${event.id}/audit`,
                ],
              ]
            : [
                [
                  "Majutus",
                  "Majutuse funktsionaalsus on loomisel.",
                  `/haldus/uritused/${event.id}/majutus`,
                ],
              ]),
        ];

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">ÜRITUS</span>
          <h1>{event.name}</h1>
          <p>{event.location || "Toimumiskoht määramata"}</p>
        </div>
        <span className={`state state-${event.status}`}>
          {event.status === "draft"
            ? "Ettevalmistamisel"
            : event.status === "active"
              ? "Aktiivne"
              : "Lõpetatud"}
        </span>
      </header>
      {access.role === "admin" ? (
        <section className="data-panel registration-master">
          <div>
            <span className="eyebrow">ESINDAJATE EELREGISTREERIMINE</span>
            <h2>
              {event.representativeRegistrationOpen
                ? "Registreerimine on avatud"
                : "Registreerimine on suletud"}
            </h2>
            <p>
              Pealüliti kehtib kõigile esindajatele avatud spordialadele.
              Alapõhised tähtajad ja peatamised kehtivad eraldi.
            </p>
          </div>
          <form action={toggleEventRegistrationAction}>
            <input name="eventId" type="hidden" value={eventId} />
            <button
              className={
                event.representativeRegistrationOpen
                  ? "secondary-button"
                  : "primary-button"
              }
              type="submit"
            >
              {event.representativeRegistrationOpen
                ? "Sulge registreerimine"
                : "Ava registreerimine"}
            </button>
          </form>
        </section>
      ) : null}
      <div className="module-grid event-modules">
        {modules.map(([title, description, href]) => (
          <Link className="module-card module-link" href={href} key={title}>
            <h2>{title}</h2>
            <p>{description}</p>
            <span className="module-action">
              Mine moodulisse <b aria-hidden="true">→</b>
            </span>
          </Link>
        ))}
      </div>
      {access.role === "admin" ? (
        <>
          <EventStatusControls
            eventId={eventId}
            finished={event.status === "finished"}
          />
          {event.status === "finished" ? (
            <p>
              <Link
                className="primary-button"
                href={`/api/events/${eventId}/final-package/pdf`}
              >
                Laadi lõplik PDF-pakett
              </Link>
            </p>
          ) : null}
        </>
      ) : null}
    </>
  );
}
