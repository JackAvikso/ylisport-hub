import { and, asc, count, eq, gt, ne } from "drizzle-orm";
import Link from "next/link";
import { requireEventAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  entries,
  events,
  institutions,
  institutionMvpSelections,
  participants,
  registrationLimits,
  representativeAssignments,
  sportLocks,
  sports,
  users,
} from "@/db/schema";
import { registrationDeadline } from "@/domain/sport";
import { openRegistrationEditorAction } from "./actions";
import { MvpSelectionForm } from "./mvp-selection-form";

const stateLabel = {
  master_closed: "Registreerimine pole veel avatud",
  sport_closed: "Registreerimine suletud",
  paused: "Registreerimine peatatud",
  deadline: "Tähtaeg möödunud",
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
  const access = await requireEventAccess(eventId);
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
  const [mvpSelection] =
    access.role === "representative" && assignment
      ? await db
          .select({
            id: participants.id,
            externalId: participants.externalId,
            fullName: participants.fullName,
            sex: participants.sex,
            institutionId: participants.institutionId,
            institutionName: institutions.name,
          })
          .from(institutionMvpSelections)
          .innerJoin(
            participants,
            eq(participants.id, institutionMvpSelections.participantId),
          )
          .innerJoin(
            institutions,
            eq(institutions.id, participants.institutionId),
          )
          .where(
            and(
              eq(institutionMvpSelections.eventId, eventId),
              eq(
                institutionMvpSelections.institutionId,
                assignment.institutionId,
              ),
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
    .where(ne(entries.status, "withdrawn"))
    .groupBy(
      entries.sportId,
      entries.representedInstitutionId,
      entries.category,
    );
  const limits = await db.select().from(registrationLimits);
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
  const sportRows = allSportRows.filter((sport) =>
    sportsWithLimits.has(sport.id),
  );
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
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">ÜRITUS</span>
          <h1>
            {access.role === "representative"
              ? `${assignment?.institutionName ?? "Kõrgkool"} – registreerimine`
              : "Eelregistreerimine"}
          </h1>
          <p>
            Võistkonnad ja individuaalosalejad ilmuvad pärast salvestamist kohe
            tulemuste sisestamise vaatesse.
          </p>
        </div>
        {access.role === "admin" ? (
          <Link
            className="primary-button"
            href={`/haldus/uritused/${eventId}/registreerimine/limiidid`}
          >
            Registreerimislimiidid
          </Link>
        ) : null}
      </header>
      {error ? <p className="form-error">{error}</p> : null}
      {access.role === "representative" && assignment ? (
        <section className="data-panel representative-tools">
          <div className="awards-section-heading">
            <div>
              <span className="eyebrow">KÕRGKOOLI TÖÖRIISTAD</span>
              <h2>Väärtuslikema osaleja valimine</h2>
              <p>Vali üks oma kõrgkooli osaleja kogu ürituse kohta.</p>
            </div>
            <Link
              className="secondary-button"
              href={`/api/events/${eventId}/participants/institution.xlsx`}
            >
              Ekspordi osalejad Excelisse
            </Link>
          </div>
          {event.representativeAwardsLockedAt || event.status === "finished" ? (
            mvpSelection ? (
              <div className="selected-mvp locked">
                <span className="state state-finished">Lukustatud</span>
                <strong>{mvpSelection.fullName}</strong>
                <span>
                  {mvpSelection.externalId} · {mvpSelection.sex} ·{" "}
                  {mvpSelection.institutionName}
                </span>
              </div>
            ) : (
              <p className="empty-state">Väärtuslikem osaleja valimata</p>
            )
          ) : (
            <MvpSelectionForm
              eventId={eventId}
              institutionId={assignment.institutionId}
              initial={
                mvpSelection?.id &&
                mvpSelection.externalId &&
                mvpSelection.fullName &&
                mvpSelection.sex &&
                mvpSelection.institutionId
                  ? {
                      id: mvpSelection.id,
                      externalId: mvpSelection.externalId,
                      fullName: mvpSelection.fullName,
                      sex: mvpSelection.sex,
                      institutionId: mvpSelection.institutionId,
                      institutionName: mvpSelection.institutionName,
                    }
                  : undefined
              }
            />
          )}
        </section>
      ) : null}
      <section className="data-panel">
        <div className="registration-dashboard">
          {sportRows.length === 0 ? (
            <p className="empty-state">
              Registreerimiseks avatud spordialasid ei ole.
            </p>
          ) : (
            sportRows.map((sport) => {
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
                access.role === "representative" ? institutionId : undefined;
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
              const lockedByOther = lock && lock.ownerUserId !== access.user.id;
              const representativeEditable =
                access.role !== "representative" || baseState === "open";
              return (
                <article className="registration-dashboard-row" key={sport.id}>
                  <span className="sport-order">{sport.displayOrder}.</span>
                  <div>
                    <strong>{sport.name}</strong>
                    <small>
                      {new Intl.DateTimeFormat("et-EE", {
                        dateStyle: "short",
                        timeStyle: "short",
                        timeZone: "Europe/Tallinn",
                      }).format(sport.startsAt)}{" "}
                      · tähtaeg{" "}
                      {new Intl.DateTimeFormat("et-EE", {
                        timeStyle: "short",
                        timeZone: "Europe/Tallinn",
                      }).format(deadline)}
                    </small>
                    {baseState === "open" && minutesLeft <= 30 ? (
                      <em className="deadline-warning">
                        Aega {minutesLeft} min
                      </em>
                    ) : null}
                    {warningCount > 0 ? (
                      <em className="warning-count">{warningCount} hoiatust</em>
                    ) : null}
                  </div>
                  <div className="capacity-summary">
                    {summary.map((item) => (
                      <span
                        className={
                          item.maximum > 0 && item.used >= item.maximum
                            ? "full"
                            : item.maximum > 0 &&
                                item.used / item.maximum >= 0.8
                              ? "near-full"
                              : ""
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
                  <span
                    className={`state state-${state === "open" ? "active" : "draft"}`}
                  >
                    {stateLabel[state]}
                  </span>
                  <div>
                    {lockedByOther ? (
                      <span className="lock-owner">Muudab {lock.username}</span>
                    ) : representativeEditable ? (
                      <form action={openRegistrationEditorAction}>
                        <input name="eventId" type="hidden" value={eventId} />
                        <input name="sportId" type="hidden" value={sport.id} />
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
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    </>
  );
}
