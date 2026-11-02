import { and, asc, count, eq, gt, ne } from "drizzle-orm";
import Link from "next/link";
import { requireEventRegistrationView } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  entries,
  events,
  institutions,
  registrationLimits,
  representativeAssignments,
  sportLocks,
  sports,
  users,
} from "@/db/schema";
import { registrationDeadline } from "@/domain/sport";
import { toggleEventRegistrationAction } from "../spordialad/actions";
import { openRegistrationEditorAction } from "./actions";

const stateLabel = {
  master_closed: "Registreerimine pole veel avatud",
  sport_closed: "Registreerimine suletud",
  paused: "Registreerimine peatatud",
  deadline: "Registreerimine lõppenud",
  limit_full: "Limiit täis",
  open: "Registreerimine avatud",
} as const;

export default async function RegistrationPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { eventId } = await params;
  const { error } = await searchParams;
  const access = await requireEventRegistrationView(eventId);
  const db = getDatabase();
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event) return null;
  const [assignment] =
    access.role === "representative"
      ? await db
          .select({
            institutionId: representativeAssignments.institutionId,
            institutionName: institutions.name,
          })
          .from(representativeAssignments)
          .innerJoin(
            institutions,
            eq(institutions.id, representativeAssignments.institutionId),
          )
          .where(
            and(
              eq(representativeAssignments.eventId, eventId),
              eq(representativeAssignments.userId, access.user.id),
            ),
          )
          .limit(1)
      : [undefined];
  const allSportRows = await db
    .select()
    .from(sports)
    .where(
      and(eq(sports.eventId, eventId), eq(sports.openToRepresentatives, true)),
    )
    .orderBy(asc(sports.displayOrder));
  const allEntries = await db
    .select({
      sportId: entries.sportId,
      institutionId: entries.representedInstitutionId,
      category: entries.category,
      used: count(),
    })
    .from(entries)
    .where(eq(entries.status, "registered"))
    .groupBy(
      entries.sportId,
      entries.representedInstitutionId,
      entries.category,
    );
  const limits = await db.select().from(registrationLimits);
  const schoolRows = await db
    .select({ id: institutions.id, name: institutions.name })
    .from(institutions)
    .where(eq(institutions.eventId, eventId))
    .orderBy(asc(institutions.name));
  const sportsWithLimits = new Set(
    limits
      .filter(
        (limit) =>
          limit.maximumEntries > 0 &&
          (access.role !== "representative" ||
            limit.institutionId === assignment?.institutionId),
      )
      .map((limit) => limit.sportId),
  );
  const sportRows = allSportRows
    .filter((sport) => sportsWithLimits.has(sport.id))
    .sort((a, b) => {
      const deadlineDifference =
        registrationDeadline(
          a.startsAt,
          a.registrationDeadlineMinutes,
        ).getTime() -
        registrationDeadline(
          b.startsAt,
          b.registrationDeadlineMinutes,
        ).getTime();
      return (
        deadlineDifference ||
        a.displayOrder - b.displayOrder ||
        a.name.localeCompare(b.name, "et")
      );
    });
  const warningRows = await db
    .select({
      sportId: entries.sportId,
      institutionId: entries.representedInstitutionId,
      warnings: entries.registrationWarningCodes,
    })
    .from(entries)
    .where(ne(entries.status, "withdrawn"));
  const activeLocks = await db
    .select({
      sportId: sportLocks.sportId,
      ownerUserId: sportLocks.ownerUserId,
      username: users.username,
    })
    .from(sportLocks)
    .innerJoin(users, eq(users.id, sportLocks.ownerUserId))
    .where(gt(sportLocks.expiresAt, new Date()));
  const institutionId = assignment?.institutionId;

  return (
    <div
      className={
        access.role === "representative"
          ? undefined
          : "staff-workflow-page staff-registration-page"
      }
    >
      <header className="page-header">
        <div>
          <span className="eyebrow">ÜRITUS</span>
          <h1>
            {access.role === "representative"
              ? `${assignment?.institutionName ?? "Kõrgkool"} – registreerimine`
              : "Eelregistreerimine"}
          </h1>
          <p>Registreeri oma võistkonna liikmed</p>
        </div>
        {access.role === "admin" ? (
          <div className="header-actions">
            <form action={toggleEventRegistrationAction}>
              <input name="eventId" type="hidden" value={eventId} />
              <button
                className={
                  event.representativeRegistrationOpen
                    ? "secondary-button"
                    : "primary-button"
                }
                disabled={event.status === "finished"}
                type="submit"
                aria-label={
                  event.representativeRegistrationOpen
                    ? "Sulge eelregistreerimine"
                    : "Ava eelregistreerimine"
                }
              >
                {event.representativeRegistrationOpen
                  ? "Sulge eelregistreerimine"
                  : "Ava eelregistreerimine"}
              </button>
            </form>
            <Link
              className="secondary-button"
              href={`/haldus/uritused/${eventId}/registreerimine/lingid`}
            >
              Lingid ala korraldajale
            </Link>
            <Link
              className="primary-button"
              href={`/haldus/uritused/${eventId}/registreerimine/limiidid`}
            >
              Registreerimislimiidid
            </Link>
          </div>
        ) : access.role === "director" ? (
          <div className="header-actions">
            <Link
              className="secondary-button"
              href={`/haldus/uritused/${eventId}/registreerimine/lingid`}
            >
              Lingid ala korraldajale
            </Link>
            <Link
              className="secondary-button"
              href={`/haldus/uritused/${eventId}/registreerimine/limiidid`}
            >
              Registreerimislimiidid
            </Link>
          </div>
        ) : access.role === "representative" ? (
          <div className="header-actions">
            <Link
              className="secondary-button"
              href={`/api/events/${eventId}/participants/institution.xlsx`}
            >
              Ekspordi osalejad Excelisse
            </Link>
          </div>
        ) : null}
      </header>
      {error ? <p className="form-error">{error}</p> : null}
      <section className="data-panel">
        {sportRows.length === 0 ? (
          <p className="empty-state">
            Registreerimiseks avatud spordialasid ei ole.
          </p>
        ) : (
          <div className="registration-overview-scroll">
            <table
              className="registration-overview-table"
              aria-label="Spordialade registreerimise ülevaade"
            >
              {access.role === "representative" ? (
                <colgroup>
                  <col style={{ width: "5%" }} />
                  <col style={{ width: "40%" }} />
                  <col style={{ width: "16%" }} />
                  <col style={{ width: "20%" }} />
                  <col style={{ width: "19%" }} />
                </colgroup>
              ) : (
                <thead>
                  <tr>
                    <th scope="col">Nr</th>
                    <th scope="col">Spordiala</th>
                    <th scope="col">Kõrgkoolide kohad</th>
                    <th scope="col">Kokku</th>
                    <th scope="col">Olek</th>
                    <th scope="col">Tegevus</th>
                  </tr>
                </thead>
              )}
              <tbody>
                {sportRows.map((sport) => {
                  const deadline = registrationDeadline(
                    sport.startsAt,
                    sport.registrationDeadlineMinutes,
                  );
                  const now = new Date();
                  const categories =
                    sport.sexMode === "mixed"
                      ? (["mixed"] as const)
                      : (["M", "N"] as const);
                  const scopeInstitution =
                    access.role === "representative"
                      ? institutionId
                      : undefined;
                  const summary = categories.map((category) => {
                    const used = allEntries
                      .filter(
                        (row) =>
                          row.sportId === sport.id &&
                          row.category === category &&
                          (!scopeInstitution ||
                            row.institutionId === scopeInstitution),
                      )
                      .reduce((sum, row) => sum + row.used, 0);
                    const maximum = limits
                      .filter(
                        (row) =>
                          row.sportId === sport.id &&
                          row.category === category &&
                          (!scopeInstitution ||
                            row.institutionId === scopeInstitution),
                      )
                      .reduce((sum, row) => sum + row.maximumEntries, 0);
                    return { category, used, maximum };
                  });
                  const baseState = !event.representativeRegistrationOpen
                    ? "master_closed"
                    : !sport.openToRepresentatives
                      ? "sport_closed"
                      : sport.registrationPaused
                        ? "paused"
                        : deadline <= now
                          ? "deadline"
                          : "open";
                  const state: keyof typeof stateLabel =
                    access.role === "representative" &&
                    baseState === "open" &&
                    summary.every((item) => item.used >= item.maximum)
                      ? "limit_full"
                      : baseState;
                  const warningCount = warningRows
                    .filter(
                      (row) =>
                        row.sportId === sport.id &&
                        (!scopeInstitution ||
                          row.institutionId === scopeInstitution),
                    )
                    .reduce((sum, row) => sum + row.warnings.length, 0);
                  const minutesLeft = Math.ceil(
                    (deadline.getTime() - now.getTime()) / 60_000,
                  );
                  const lock = activeLocks.find(
                    (item) => item.sportId === sport.id,
                  );
                  const lockedByOther =
                    lock && lock.ownerUserId !== access.user.id;
                  const representativeEditable =
                    access.role !== "director" &&
                    (access.role !== "representative" || baseState === "open");
                  const schoolSummary = schoolRows
                    .filter(
                      (school) =>
                        access.role !== "representative" ||
                        school.id === institutionId,
                    )
                    .map((school) => ({
                      school,
                      maximum: limits
                        .filter(
                          (limit) =>
                            limit.sportId === sport.id &&
                            limit.institutionId === school.id,
                        )
                        .reduce((sum, limit) => sum + limit.maximumEntries, 0),
                      used: allEntries
                        .filter(
                          (entry) =>
                            entry.sportId === sport.id &&
                            entry.institutionId === school.id,
                        )
                        .reduce((sum, entry) => sum + entry.used, 0),
                    }))
                    .filter((row) => row.maximum > 0);
                  return (
                    <tr key={sport.id}>
                      <td className="registration-overview-order">
                        {sport.displayOrder}.
                      </td>
                      <td className="registration-overview-sport">
                        <strong>{sport.name}</strong>
                        {baseState === "open" && minutesLeft <= 30 ? (
                          <em className="deadline-warning">
                            Aega {minutesLeft} min
                          </em>
                        ) : null}
                        {warningCount > 0 ? (
                          <em className="warning-count">
                            {warningCount} hoiatust
                          </em>
                        ) : null}
                      </td>
                      {access.role !== "representative" ? (
                        <td>
                          <details className="registration-school-details">
                            <summary>{schoolSummary.length} kõrgkooli</summary>
                            <div className="registration-school-table-scroll">
                              <table className="registration-school-table">
                                <thead>
                                  <tr>
                                    <th scope="col">Kõrgkool</th>
                                    <th scope="col">Kohti</th>
                                    <th scope="col">Registreeritud</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {schoolSummary.map((row) => (
                                    <tr key={row.school.id}>
                                      <th scope="row">{row.school.name}</th>
                                      <td>{row.maximum}</td>
                                      <td>
                                        <span
                                          className={`registration-school-fill ${row.used >= row.maximum ? "complete" : row.used > 0 ? "partial" : "empty"}`}
                                        >
                                          {row.used}
                                        </span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </details>
                        </td>
                      ) : null}
                      <td>
                        <div className="capacity-summary registration-overview-capacity">
                          {summary.map((item) => (
                            <span
                              className={
                                item.maximum === 0
                                  ? "unavailable"
                                  : item.used >= item.maximum
                                    ? "full"
                                    : item.used === 0
                                      ? "empty"
                                      : "partial"
                              }
                              key={item.category}
                            >
                              {item.category === "mixed"
                                ? "Kokku"
                                : item.category === "M"
                                  ? "Mehed"
                                  : "Naised"}{" "}
                              {item.used}/{item.maximum}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`registration-overview-state state state-${state === "open" ? "active" : state === "deadline" ? "deadline" : "draft"}`}
                        >
                          {state === "open"
                            ? `Registreerimine lõpeb ${new Intl.DateTimeFormat(
                                "et-EE",
                                {
                                  dateStyle: "short",
                                  timeStyle: "short",
                                  hourCycle: "h23",
                                  timeZone: "Europe/Tallinn",
                                },
                              ).format(deadline)}`
                            : stateLabel[state]}
                        </span>
                      </td>
                      <td className="registration-overview-action">
                        {lockedByOther ? (
                          <span className="lock-owner">
                            Muudab {lock.username}
                          </span>
                        ) : representativeEditable ? (
                          <form action={openRegistrationEditorAction}>
                            <input
                              name="eventId"
                              type="hidden"
                              value={eventId}
                            />
                            <input
                              name="sportId"
                              type="hidden"
                              value={sport.id}
                            />
                            <button className="primary-button" type="submit">
                              Vaata ja muuda
                            </button>
                          </form>
                        ) : (
                          <Link
                            className="secondary-button"
                            href={`/haldus/uritused/${eventId}/registreerimine/${sport.id}`}
                          >
                            Vaata
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
