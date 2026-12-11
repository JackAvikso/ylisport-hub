import { EventPageEyebrow } from "@/app/haldus/uritused/[eventId]/event-breadcrumb";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { events, sports } from "@/db/schema";
import { formatEstonianDateTimeLocal } from "@/domain/datetime";
import { registrationDeadline } from "@/domain/sport";
import { sportResultOptionLabel } from "@/domain/sport-result-option";
import {
  deleteSportAction,
  toggleSportRegistrationPauseAction,
} from "../actions";
import {
  SportBaseSettingsForm,
  SportScheduleForm,
} from "./sport-settings-forms";

export default async function SportPage({
  params,
}: {
  params: Promise<{ eventId: string; sportId: string }>;
}) {
  const { eventId, sportId } = await params;
  const access = await requireEventStaffAccess(eventId);
  const db = getDatabase();
  const [sport] = await db
    .select()
    .from(sports)
    .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
    .limit(1);
  if (!sport) notFound();
  const [event] = await db
    .select({
      startsAt: events.startsAt,
      endsAt: events.endsAt,
      registrationOpen: events.representativeRegistrationOpen,
    })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  const canEdit = access.role === "admin" || access.role === "entrant";
  const deadline = registrationDeadline(
    sport.startsAt,
    sport.registrationDeadlineMinutes,
  );
  return (
    <div className="staff-workflow-page staff-sports-page">
      <header className="page-header">
        <div>
          <EventPageEyebrow
            current={sport.name}
            parent={{ path: "spordialad", label: "Spordialad" }}
          >
            SPORDIALA {sport.displayOrder}
          </EventPageEyebrow>
          <h1>{sport.name}</h1>
          <p>
            {new Intl.DateTimeFormat("et-EE", {
              dateStyle: "long",
              timeStyle: "short",
              hourCycle: "h23",
              timeZone: "Europe/Tallinn",
            }).format(sport.startsAt)}
          </p>
        </div>
        {canEdit ? (
          <Link
            className="secondary-button"
            href={`/api/events/${eventId}/sports/${sportId}/template`}
          >
            Laadi Exceli näidisfail
          </Link>
        ) : null}
      </header>
      <section className="data-panel settings-grid">
        <div>
          <span>Sooarvestus</span>
          <strong>
            {sport.sexMode === "mixed"
              ? "Segaarvestus – M ja N koos"
              : "Mehed ja naised eraldi"}
          </strong>
        </div>
        <div>
          <span>Vorm</span>
          <strong>
            {sport.form === "individual"
              ? "Individuaal"
              : `Võistkond, ${sport.teamMinSize ?? 2}–${sport.teamMaxSize} liiget`}
          </strong>
        </div>
        <div>
          <span>Tulemuse tüüp</span>
          <strong>
            {sportResultOptionLabel(
              sport.resultType,
              sport.timeHasSeparateStart,
              sport.distanceUnit,
            )}
          </strong>
        </div>
        <div>
          <span>Voorud</span>
          <strong>
            {sport.hasFinalRound ? "Eelvoor ja finaal" : "Üks lõpptulemus"}
          </strong>
        </div>
        <div>
          <span>Tulemusarvestus</span>
          <strong>{sport.includeInPerformance ? "Jah" : "Ei"}</strong>
        </div>
        <div>
          <span>Esindajale avatud</span>
          <strong>{sport.openToRepresentatives ? "Jah" : "Ei"}</strong>
        </div>
        <div>
          <span>Põhiseaded</span>
          <strong>Muudetavad andmete sobivuse kontrolliga</strong>
        </div>
        <div>
          <span>Registreerimistähtaeg</span>
          <strong>
            {new Intl.DateTimeFormat("et-EE", {
              dateStyle: "short",
              timeStyle: "short",
              hourCycle: "h23",
              timeZone: "Europe/Tallinn",
            }).format(deadline)}
          </strong>
        </div>
        <div>
          <span>Esindajate registreerimine</span>
          <strong>
            {!event?.registrationOpen
              ? "Üritusel suletud"
              : !sport.openToRepresentatives
                ? "Sellel alal suletud"
                : sport.registrationPaused
                  ? "Ajutiselt peatatud"
                  : deadline <= new Date()
                    ? "Tähtaeg möödunud"
                    : "Avatud"}
          </strong>
        </div>
      </section>
      {canEdit ? (
        <>
          <section>
            <div className="section-heading">
              <div>
                <h2>Algusaeg</h2>
                <p>Algusaeg peab jääma ürituse ajavahemikku.</p>
              </div>
            </div>
            <SportScheduleForm
              eventId={eventId}
              sportId={sportId}
              startsAt={formatEstonianDateTimeLocal(sport.startsAt)}
              endsAt={
                sport.endsAt
                  ? formatEstonianDateTimeLocal(sport.endsAt)
                  : undefined
              }
              min={
                event?.startsAt
                  ? formatEstonianDateTimeLocal(event.startsAt)
                  : undefined
              }
              max={
                event?.endsAt
                  ? formatEstonianDateTimeLocal(event.endsAt)
                  : undefined
              }
            />
          </section>
          <section>
            <div className="section-heading">
              <div>
                <h2>Põhiseaded</h2>
                <p>
                  Registreeringud säilivad. Sobimatute tulemuste tühjendamine
                  vajab kinnitust. Enne muutmist võta tulemused avalikust maha
                  ja peata sisestamine.
                </p>
              </div>
            </div>
            <SportBaseSettingsForm
              eventId={eventId}
              sportId={sportId}
              disabled={false}
              sport={{
                tournamentUrl: sport.tournamentUrl,
                name: sport.name,
                startsAt: formatEstonianDateTimeLocal(sport.startsAt),
                sexMode: sport.sexMode,
                form: sport.form,
                teamMaxSize: sport.teamMaxSize,
                teamMinSize: sport.teamMinSize,
                teamMinWomen: sport.teamMinWomen,
                allowMixedInstitutions: sport.allowMixedInstitutions,
                hasFinalRound: sport.hasFinalRound,
                allowRectorDoublePoints: sport.allowRectorDoublePoints,
                pointsSegmentsCount: sport.pointsSegmentsCount,
                resultType: sport.resultType,
                distanceUnit: sport.distanceUnit,
                pointsDirection: sport.pointsDirection,
                timeDirection: sport.timeDirection,
                combinedStages: sport.combinedStages,
                combinedPrimary: sport.combinedPrimary,
                timeHasSeparateStart: sport.timeHasSeparateStart,
                includeInPerformance: sport.includeInPerformance,
                openToRepresentatives: sport.openToRepresentatives,
              }}
            />
          </section>
        </>
      ) : null}
      {access.role === "admin" && sport.openToRepresentatives ? (
        <section className="data-panel">
          <div className="section-heading">
            <div>
              <h2>Alapõhine registreerimine</h2>
              <p>
                Ajutine peatamine ei kustuta olemasolevaid registreeringuid.
              </p>
            </div>
            <form action={toggleSportRegistrationPauseAction}>
              <input name="eventId" type="hidden" value={eventId} />
              <input name="sportId" type="hidden" value={sportId} />
              <button
                className={
                  sport.registrationPaused
                    ? "primary-button"
                    : "secondary-button"
                }
                type="submit"
              >
                {sport.registrationPaused
                  ? "Jätka registreerimist"
                  : "Peata registreerimine"}
              </button>
            </form>
          </div>
        </section>
      ) : null}
      {access.role === "admin" ? (
        <section className="danger-zone">
          <h2>Kustuta spordiala</h2>
          <p>
            Kustutamine eemaldab ka kõik ala registreeringud ja tulemused ning
            seda ei saa tagasi võtta.
          </p>
          <form action={deleteSportAction}>
            <input name="eventId" type="hidden" value={eventId} />
            <input name="sportId" type="hidden" value={sportId} />
            <label>
              Kinnitamiseks kirjuta „{sport.name}“
              <input name="confirmation" required />
            </label>
            <button className="danger-button" type="submit">
              Kustuta spordiala
            </button>
          </form>
        </section>
      ) : null}
    </div>
  );
}
