import { and, count, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { entries, events, sports } from "@/db/schema";
import { formatEstonianDateTimeLocal } from "@/domain/datetime";
import { registrationDeadline } from "@/domain/sport";
import { sportResultOptionLabel } from "@/domain/sport-result-option";
import {
  deleteSportAction,
  toggleSportRegistrationPauseAction,
} from "../actions";
import {
  SportBaseSettingsForm,
  SportTeamSizeForm,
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
  const [[{ entryCount }], [event]] = await Promise.all([
    db
      .select({ entryCount: count() })
      .from(entries)
      .where(eq(entries.sportId, sportId)),
    db
      .select({ registrationOpen: events.representativeRegistrationOpen })
      .from(events)
      .where(eq(events.id, eventId))
      .limit(1),
  ]);
  const canEdit = access.role !== "representative";
  const baseLocked = sport.settingsLocked || entryCount > 0;
  const deadline = registrationDeadline(
    sport.startsAt,
    sport.registrationDeadlineMinutes,
  );
  return (
    <div className="staff-workflow-page staff-sports-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">SPORDIALA {sport.displayOrder}</span>
          <h1>{sport.name}</h1>
          <p>
            {new Intl.DateTimeFormat("et-EE", {
              dateStyle: "long",
              timeStyle: "short",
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
            )}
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
          <strong>
            {baseLocked ? "Lukustatud" : "Muudetavad kuni esimese osaluseni"}
          </strong>
        </div>
        <div>
          <span>Registreerimistähtaeg</span>
          <strong>
            {new Intl.DateTimeFormat("et-EE", {
              dateStyle: "short",
              timeStyle: "short",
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
                <p>Algusaega saab muuta ka pärast põhiseadete lukustumist.</p>
              </div>
            </div>
            <SportScheduleForm
              eventId={eventId}
              sportId={sportId}
              startsAt={formatEstonianDateTimeLocal(sport.startsAt)}
            />
          </section>
          <section>
            <div className="section-heading">
              <div>
                <h2>Põhiseaded</h2>
                <p>Esimene osalus lukustab selle ploki automaatselt.</p>
              </div>
            </div>
            <SportBaseSettingsForm
              eventId={eventId}
              sportId={sportId}
              disabled={baseLocked}
              sport={{
                name: sport.name,
                startsAt: formatEstonianDateTimeLocal(sport.startsAt),
                sexMode: sport.sexMode,
                form: sport.form,
                teamMaxSize: sport.teamMaxSize,
                teamMinSize: sport.teamMinSize,
                pointsSegmentsCount: sport.pointsSegmentsCount,
                resultType: sport.resultType,
                pointsDirection: sport.pointsDirection,
                combinedPrimary: sport.combinedPrimary,
                timeHasSeparateStart: sport.timeHasSeparateStart,
                includeInPerformance: sport.includeInPerformance,
                openToRepresentatives: sport.openToRepresentatives,
              }}
            />
            {baseLocked && sport.form === "team" ? (
              <SportTeamSizeForm
                eventId={eventId}
                sportId={sportId}
                minimum={sport.teamMinSize ?? 2}
                maximum={sport.teamMaxSize ?? 2}
              />
            ) : null}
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
