import { and, asc, eq, gt, inArray, ne } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  entries,
  entryMembers,
  events,
  institutions,
  participants,
  representativeAssignments,
  results,
  sportLocks,
  sports,
  users,
} from "@/db/schema";
import { registrationDeadline } from "@/domain/sport";
import {
  closeRegistrationEditorAction,
  deleteRegistrationAction,
  forceReleaseSportLockAction,
} from "../actions";
import { LockHeartbeat } from "./lock-heartbeat";
import { RegistrationForm } from "./registration-form";

const warningLabels: Record<string, string> = {
  MEMBER_FROM_OTHER_INSTITUTION: "Võistkonnas on teise kõrgkooli liige",
  PARTICIPANT_ALREADY_REGISTERED: "Osaleja on samal alal juba teises kirjes",
  REGISTRATION_LIMIT_EXCEEDED: "Registreerimislimiit on ületatud",
  INVALID_SEX_CATEGORY: "Osaleja soo muutus ei sobi M/N eraldi arvestusse",
};

export default async function RegistrationSportPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string; sportId: string }>;
  searchParams: Promise<{ edit?: string; entryId?: string }>;
}) {
  const { eventId, sportId } = await params;
  const { edit, entryId: editingEntryId } = await searchParams;
  const access = await requireEventAccess(eventId);
  const db = getDatabase();
  const [[sport], [event], institutionRows] = await Promise.all([
    db
      .select()
      .from(sports)
      .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
      .limit(1),
    db.select().from(events).where(eq(events.id, eventId)).limit(1),
    db
      .select({ id: institutions.id, name: institutions.name })
      .from(institutions)
      .where(eq(institutions.eventId, eventId))
      .orderBy(asc(institutions.name)),
  ]);
  if (
    !sport ||
    !event ||
    (access.role === "representative" && !sport.openToRepresentatives)
  )
    notFound();
  const [assignment] =
    access.role === "representative"
      ? await db
          .select({ institutionId: representativeAssignments.institutionId })
          .from(representativeAssignments)
          .where(
            and(
              eq(representativeAssignments.eventId, eventId),
              eq(representativeAssignments.userId, access.user.id),
            ),
          )
          .limit(1)
      : [undefined];
  if (access.role === "representative" && !assignment) notFound();

  const [lock] = await db
    .select({
      ownerUserId: sportLocks.ownerUserId,
      sessionId: sportLocks.sessionId,
      expiresAt: sportLocks.expiresAt,
      username: users.username,
    })
    .from(sportLocks)
    .innerJoin(users, eq(users.id, sportLocks.ownerUserId))
    .where(
      and(
        eq(sportLocks.sportId, sportId),
        gt(sportLocks.expiresAt, new Date()),
      ),
    )
    .limit(1);
  const ownLock = Boolean(
    lock &&
    lock.ownerUserId === access.user.id &&
    lock.sessionId === access.user.sessionId,
  );
  const deadline = registrationDeadline(
    sport.startsAt,
    sport.registrationDeadlineMinutes,
  );
  const representativeCanEdit =
    event.representativeRegistrationOpen &&
    sport.openToRepresentatives &&
    !sport.registrationPaused &&
    deadline > new Date();
  const editing =
    edit === "1" &&
    ownLock &&
    (access.role !== "representative" || representativeCanEdit);

  const entryRows = await db
    .select({
      entry: entries,
      institutionName: institutions.name,
      resultStatus: results.status,
    })
    .from(entries)
    .leftJoin(
      institutions,
      eq(institutions.id, entries.representedInstitutionId),
    )
    .leftJoin(results, eq(results.entryId, entries.id))
    .where(
      and(
        eq(entries.sportId, sportId),
        ne(entries.status, "withdrawn"),
        ...(access.role === "representative"
          ? [eq(entries.representedInstitutionId, assignment!.institutionId)]
          : []),
      ),
    )
    .orderBy(asc(entries.createdAt));
  const entryIds = entryRows.map((row) => row.entry.id);
  const members = entryIds.length
    ? await db
        .select({
          entryId: entryMembers.entryId,
          participantId: participants.id,
          externalId: participants.externalId,
          fullName: participants.fullName,
          sex: participants.sex,
          institutionId: participants.institutionId,
          institutionName: institutions.name,
          memberOrder: entryMembers.memberOrder,
        })
        .from(entryMembers)
        .innerJoin(
          participants,
          eq(participants.id, entryMembers.participantId),
        )
        .leftJoin(institutions, eq(institutions.id, participants.institutionId))
        .where(inArray(entryMembers.entryId, entryIds))
        .orderBy(asc(entryMembers.memberOrder))
    : [];
  const editingEntry = editingEntryId
    ? entryRows.find((row) => row.entry.id === editingEntryId)
    : undefined;
  const editingMembers = editingEntry
    ? members
        .filter(
          (member) =>
            member.entryId === editingEntry.entry.id &&
            member.externalId &&
            member.fullName &&
            member.sex &&
            member.institutionId &&
            member.institutionName,
        )
        .map((member) => ({
          id: member.participantId,
          externalId: member.externalId!,
          fullName: member.fullName!,
          sex: member.sex!,
          institutionId: member.institutionId!,
          institutionName: member.institutionName!,
        }))
    : [];

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">REGISTREERIMINE</span>
          <h1>{sport.name}</h1>
          <p>
            Algus{" "}
            {new Intl.DateTimeFormat("et-EE", {
              dateStyle: "long",
              timeStyle: "short",
              timeZone: "Europe/Tallinn",
            }).format(sport.startsAt)}{" "}
            · tähtaeg{" "}
            {new Intl.DateTimeFormat("et-EE", {
              dateStyle: "short",
              timeStyle: "short",
              timeZone: "Europe/Tallinn",
            }).format(deadline)}
          </p>
        </div>
        <Link
          className="secondary-button"
          href={`/haldus/uritused/${eventId}/registreerimine`}
        >
          Tagasi ülevaatesse
        </Link>
      </header>
      {edit === "1" && !editing ? (
        <p className="form-error">
          Muutmisrežiim ei ole saadaval.{" "}
          {lock && !ownLock
            ? `Ala muudab ${lock.username}.`
            : access.role === "representative" && !representativeCanEdit
              ? "Registreerimine on suletud, peatatud või tähtaeg on möödunud."
              : "Ava ala ülevaatest uuesti muutmiseks."}
        </p>
      ) : null}
      {editing ? <LockHeartbeat eventId={eventId} sportId={sportId} /> : null}
      {editing ? (
        <section>
          <div className="section-heading">
            <div>
              <h2>
                {editingEntry
                  ? "Muuda registreeringut"
                  : `Lisa ${sport.form === "team" ? "võistkond" : "individuaalosaleja"}`}
              </h2>
              <p>
                Sugu, nimi, ID ja tegelik kõrgkool tulevad alati osalejate
                alusandmetest.
              </p>
            </div>
            {editingEntry ? (
              <Link className="secondary-button" href="?edit=1">
                Tühista muutmine
              </Link>
            ) : null}
          </div>
          <RegistrationForm
            eventId={eventId}
            sportId={sportId}
            form={sport.form}
            teamMaxSize={sport.teamMaxSize}
            role={access.role}
            ownInstitutionId={assignment?.institutionId ?? null}
            institutions={institutionRows}
            deadlineIso={deadline.toISOString()}
            initialEntry={
              editingEntry
                ? {
                    id: editingEntry.entry.id,
                    teamName: editingEntry.entry.teamName,
                    representedInstitutionId:
                      editingEntry.entry.representedInstitutionId,
                    members: editingMembers,
                  }
                : undefined
            }
          />
        </section>
      ) : null}
      <section className="data-panel">
        <div className="section-heading">
          <div>
            <h2>Registreeringud</h2>
            <p>
              {entryRows.length} kirjet · tulemuse loob süsteem kohe olekuga
              „Tulemus puudub“.
            </p>
          </div>
          {editing ? (
            <form action={closeRegistrationEditorAction}>
              <input name="eventId" type="hidden" value={eventId} />
              <input name="sportId" type="hidden" value={sportId} />
              <button className="primary-button" type="submit">
                Salvesta ja sule
              </button>
            </form>
          ) : null}
        </div>
        <div className="registration-list">
          {entryRows.length === 0 ? (
            <p className="empty-state">Registreeringuid ei ole.</p>
          ) : (
            entryRows.map(({ entry, institutionName, resultStatus }) => {
              const entryMembersList = members.filter(
                (member) => member.entryId === entry.id,
              );
              const canChange =
                editing &&
                (access.role !== "representative" ||
                  resultStatus === "missing");
              return (
                <article className="registration-row" key={entry.id}>
                  <div>
                    <strong>
                      {entry.teamName ??
                        entryMembersList[0]?.fullName ??
                        "Nimetu kirje"}
                    </strong>
                    <span>
                      {institutionName} · kategooria {entry.category} ·{" "}
                      {resultStatus === "missing"
                        ? "Tulemus puudub"
                        : resultStatus?.toUpperCase()}
                    </span>
                    {entryMembersList.map((member) => (
                      <small key={member.participantId}>
                        {member.memberOrder}. {member.fullName},{" "}
                        {member.externalId}, {member.sex},{" "}
                        {member.institutionName}
                      </small>
                    ))}
                    {entry.registrationWarningCodes.map((warning) => (
                      <em className="warning-text" key={warning}>
                        {warningLabels[warning] ?? warning}
                      </em>
                    ))}
                  </div>
                  {canChange ? (
                    <div className="registration-actions">
                      <Link
                        className="secondary-button"
                        href={`?edit=1&entryId=${entry.id}`}
                      >
                        Muuda
                      </Link>
                      <form action={deleteRegistrationAction}>
                        <input name="eventId" type="hidden" value={eventId} />
                        <input name="sportId" type="hidden" value={sportId} />
                        <input name="entryId" type="hidden" value={entry.id} />
                        {resultStatus !== "missing" ? (
                          <label className="toggle-row">
                            <input
                              name="confirmResultDeletion"
                              type="checkbox"
                            />
                            Kustuta ka tulemus
                          </label>
                        ) : null}
                        <button
                          className="link-button danger-link"
                          type="submit"
                        >
                          Kustuta
                        </button>
                      </form>
                    </div>
                  ) : null}
                </article>
              );
            })
          )}
        </div>
      </section>
      {access.role === "admin" && lock && !ownLock ? (
        <section className="danger-zone">
          <h2>Vabasta muutmislukk</h2>
          <p>
            Ala muudab {lock.username}. Sundvabastamine katkestab tema
            muutmisõiguse ja logitakse.
          </p>
          <form action={forceReleaseSportLockAction}>
            <input name="eventId" type="hidden" value={eventId} />
            <input name="sportId" type="hidden" value={sportId} />
            <button className="danger-button" type="submit">
              Vabasta lukk
            </button>
          </form>
        </section>
      ) : null}
    </>
  );
}
