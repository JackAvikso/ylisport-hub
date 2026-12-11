import { EventPageEyebrow } from "@/app/haldus/uritused/[eventId]/event-breadcrumb";
import { openRegistrationEditorAction } from "../actions";
import { and, asc, eq, gt, inArray, ne } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireEventRegistrationView } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  entries,
  entryMembers,
  events,
  institutions,
  participants,
  registrationLimits,
  representativeAssignments,
  results,
  sports,
} from "@/db/schema";
import { registrationDeadline } from "@/domain/sport";

import { CloseRegistrationEditorForm } from "./close-registration-editor-form";
import { DeleteRegistrationForm } from "./delete-registration-form";
import { RegistrationForm } from "./registration-form";
import { effectiveRegistrationWarnings } from "@/registration/effective-warnings";

const warningLabels: Record<string, string> = {
  TEAM_NAME_REPLACED:
    "Võistkonna nimi oli kasutusel ja asendati. Muuda nime vajaduse korral.",
  SPORT_SETTINGS_CONFLICT:
    "Registreering ei vasta muudetud ala seadetele. Kontrolli liikmete arvu, sugu ja kõrgkoole.",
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
  searchParams: Promise<{ edit?: string; entryId?: string; error?: string }>;
}) {
  const { eventId, sportId } = await params;
  const { edit, entryId: editingEntryId, error } = await searchParams;
  const access = await requireEventRegistrationView(eventId);
  const db = getDatabase();
  const [[sport], [event], institutionRows] = await Promise.all([
    db
      .select()
      .from(sports)
      .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
      .limit(1),
    db.select().from(events).where(eq(events.id, eventId)).limit(1),
    db
      .select({ id: institutions.id, name: institutions.shortName })
      .from(institutions)
      .where(eq(institutions.eventId, eventId))
      .orderBy(asc(institutions.shortName)),
  ]);
  if (!sport || !event || !sport.openToRepresentatives) notFound();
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
  const representativeSportTabs =
    access.role === "representative"
      ? await db
          .select({ id: sports.id, name: sports.name })
          .from(sports)
          .innerJoin(
            registrationLimits,
            eq(registrationLimits.sportId, sports.id),
          )
          .where(
            and(
              eq(sports.eventId, eventId),
              eq(sports.openToRepresentatives, true),
              eq(sports.form, "team"),
              eq(registrationLimits.institutionId, assignment!.institutionId),
              gt(registrationLimits.maximumEntries, 0),
            ),
          )
          .orderBy(asc(sports.displayOrder))
      : [];
  const sportTabs = [
    ...new Map(representativeSportTabs.map((row) => [row.id, row])).values(),
  ];

  const ownLock =
    access.role !== "director" &&
    access.role !== "representative" &&
    edit === "1";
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
    access.role !== "director" &&
    (access.role === "representative" || (edit === "1" && ownLock)) &&
    (access.role !== "representative" || representativeCanEdit);

  const rawEntryRows = await db
    .select({
      entry: entries,
      warnings: effectiveRegistrationWarnings(),
      institutionName: institutions.shortName,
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
  const entryRows = rawEntryRows.map(({ warnings, ...row }) => ({
    ...row,
    entry: { ...row.entry, registrationWarningCodes: warnings },
  }));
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
          institutionName: institutions.shortName,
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
  const knownMemberIds = [
    ...new Set(members.map((member) => member.participantId)),
  ];
  const duplicateMemberships = knownMemberIds.length
    ? await db
        .select({
          participantId: entryMembers.participantId,
          entryId: entries.id,
          teamName: entries.teamName,
        })
        .from(entryMembers)
        .innerJoin(entries, eq(entries.id, entryMembers.entryId))
        .where(
          and(
            eq(entries.sportId, sportId),
            ne(entries.status, "withdrawn"),
            inArray(entryMembers.participantId, knownMemberIds),
          ),
        )
    : [];
  function duplicateMessage(entryId: string) {
    return (
      members
        .filter((member) => member.entryId === entryId)
        .flatMap((member) =>
          duplicateMemberships
            .filter(
              (other) =>
                other.participantId === member.participantId &&
                other.entryId !== entryId,
            )
            .map(
              (other) =>
                `ID ${member.externalId} · ${member.fullName} on juba kirjas${other.teamName ? ` võistkonnas „${other.teamName}“` : " individuaalosalejana"}.`,
            ),
        )
        .join(" ") || warningLabels.PARTICIPANT_ALREADY_REGISTERED
    );
  }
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
  const representativeTeamView =
    access.role === "representative" && sport.form === "team";
  const registrationForm = editing ? (
    <RegistrationForm
      key={editingEntry?.entry.id ?? "new"}
      eventId={eventId}
      sportId={sportId}
      form={sport.form}
      teamMaxSize={sport.teamMaxSize}
      teamMinSize={sport.teamMinSize}
      teamMinWomen={sport.teamMinWomen}
      allowMixedInstitutions={sport.allowMixedInstitutions}
      role={access.role}
      ownInstitutionId={assignment?.institutionId ?? null}
      institutions={institutionRows}
      deadlineIso={deadline.toISOString()}
      initialEntry={
        editingEntry
          ? {
              id: editingEntry.entry.id,
              teamName: editingEntry.entry.teamName,
              updatedAt: editingEntry.entry.updatedAt.toISOString(),
              representedInstitutionId:
                editingEntry.entry.representedInstitutionId,
              members: editingMembers,
            }
          : undefined
      }
    />
  ) : null;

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
          <EventPageEyebrow
            current={sport.name}
            parent={{ path: "registreerimine", label: "Eelregistreerimine" }}
          >
            REGISTREERIMINE
          </EventPageEyebrow>
          <h1>{sport.name}</h1>
          <p>
            Algus{" "}
            {new Intl.DateTimeFormat("et-EE", {
              dateStyle: "long",
              timeStyle: "short",
              hourCycle: "h23",
              timeZone: "Europe/Tallinn",
            }).format(sport.startsAt)}{" "}
            · tähtaeg{" "}
            {new Intl.DateTimeFormat("et-EE", {
              dateStyle: "short",
              timeStyle: "short",
              hourCycle: "h23",
              timeZone: "Europe/Tallinn",
            }).format(deadline)}
          </p>
        </div>
        <div className="header-actions">
          {sport.form === "team" ? (
            <a
              className="secondary-button"
              href={`/api/events/${eventId}/sports/${sportId}/teams/xlsx`}
            >
              Expordi võistkonnad Excelisse
            </a>
          ) : null}
          {(access.role === "admin" || access.role === "entrant") &&
          !editing ? (
            <form action={openRegistrationEditorAction}>
              <input name="eventId" type="hidden" value={eventId} />
              <input name="sportId" type="hidden" value={sportId} />
              <button className="primary-button" type="submit">
                Ava muutmiseks
              </button>
            </form>
          ) : null}
          {ownLock ? (
            <CloseRegistrationEditorForm eventId={eventId} sportId={sportId} />
          ) : (
            <Link
              className="secondary-button"
              href={`/haldus/uritused/${eventId}/registreerimine`}
            >
              Tagasi ülevaatesse
            </Link>
          )}
        </div>
      </header>
      {representativeTeamView && sportTabs.length > 0 ? (
        <nav
          aria-label="Vali spordiala"
          className="lodging-unit-tabs registration-sport-tabs"
        >
          {sportTabs.map((item) =>
            ownLock && item.id !== sportId ? (
              <span
                aria-disabled="true"
                key={item.id}
                title="Sulge muutmine enne ala vahetamist"
              >
                {item.name}
              </span>
            ) : (
              <Link
                aria-current={item.id === sportId ? "page" : undefined}
                href={`/haldus/uritused/${eventId}/registreerimine/${item.id}`}
                key={item.id}
              >
                {item.name}
              </Link>
            ),
          )}
        </nav>
      ) : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {edit === "1" && !editing ? (
        <p className="form-error">
          Muutmisrežiim ei ole saadaval.{" "}
          {access.role === "representative" && !representativeCanEdit
            ? "Registreerimine on suletud, peatatud või tähtaeg on möödunud."
            : "Ava ala ülevaatest uuesti muutmiseks."}
        </p>
      ) : null}
      {editing && representativeTeamView && !editingEntry ? (
        <details className="registration-add-accordion" open>
          <summary className="registration-team-summary">
            <span className="registration-team-icon" aria-hidden="true">
              +
            </span>
            <span className="registration-team-summary-main">
              <strong>Lisa võistkond</strong>
              <small>Vali osalejad nime või ID järgi</small>
            </span>
            <span className="registration-team-chevron" aria-hidden="true">
              ⌄
            </span>
          </summary>
          <div className="registration-team-accordion-body">
            {registrationForm}
          </div>
        </details>
      ) : editing && !representativeTeamView ? (
        <section className="registration-editor-section">
          <div className="section-heading">
            <div>
              <h2>
                {editingEntry
                  ? "Muuda registreeringut"
                  : `Lisa ${sport.form === "team" ? "võistkond" : "individuaalosaleja"}`}
              </h2>
              <p>
                {editingEntry && sport.form === "team"
                  ? "Muuda võistkonna nime ja liikmeid: eemalda seniseid või otsi uusi nime või ID järgi."
                  : "Sugu, nimi, ID ja tegelik kõrgkool tulevad alati osalejate alusandmetest."}
              </p>
            </div>
            {editingEntry ? (
              <Link className="secondary-button" href="?edit=1">
                Tühista muutmine
              </Link>
            ) : null}
          </div>
          {registrationForm}
        </section>
      ) : null}
      <section className="data-panel">
        <div className="section-heading">
          <div>
            <h2>Registreeringud</h2>
            <p>
              {entryRows.length}{" "}
              {entryRows.length === 1 ? "registreering" : "registreeringut"}
            </p>
          </div>
        </div>
        <div className="registration-list">
          {entryRows.length === 0 ? (
            <p className="empty-state">Registreeringuid ei ole.</p>
          ) : (
            entryRows.map(({ entry, institutionName, resultStatus }, index) => {
              const entryMembersList = members.filter(
                (member) => member.entryId === entry.id,
              );
              const teamName =
                entry.teamName ??
                entryMembersList[0]?.fullName ??
                "Nimetu kirje";
              const canChange =
                editing &&
                (access.role !== "representative" ||
                  resultStatus === "missing");
              if (representativeTeamView) {
                return (
                  <details
                    className="registration-team-accordion"
                    key={entry.id}
                    open={
                      editingEntry?.entry.id === entry.id ||
                      (!editingEntry && index === 0)
                    }
                  >
                    <summary className="registration-team-summary">
                      <span
                        className="registration-team-icon"
                        aria-hidden="true"
                      >
                        {index + 1}
                      </span>
                      <span className="registration-team-summary-main">
                        <strong>{teamName}</strong>
                        <small>
                          {institutionName ?? "Kõrgkool määramata"} ·{" "}
                          {entryMembersList.length} liiget
                        </small>
                      </span>
                      {entry.registrationWarningCodes.length > 0 ? (
                        <span className="registration-team-warning">
                          {entry.registrationWarningCodes.length} hoiatust
                        </span>
                      ) : null}
                      <span
                        className="registration-team-chevron"
                        aria-hidden="true"
                      >
                        ⌄
                      </span>
                    </summary>
                    <div className="registration-team-accordion-body">
                      <div className="registration-team-members">
                        <span>Võistkonna liikmed</span>
                        <ol>
                          {entryMembersList.map((member) => (
                            <li key={member.participantId}>
                              <span className="registration-member-order">
                                {member.memberOrder}.
                              </span>
                              <strong>{member.fullName}</strong>
                              <small>
                                ID {member.externalId} · {member.sex} ·{" "}
                                {member.institutionName}
                              </small>
                            </li>
                          ))}
                        </ol>
                      </div>
                      {entry.registrationWarningCodes.map((warning) => (
                        <p className="row-warning" role="status" key={warning}>
                          {warning === "PARTICIPANT_ALREADY_REGISTERED"
                            ? duplicateMessage(entry.id)
                            : (warningLabels[warning] ?? warning)}
                        </p>
                      ))}
                      {canChange ? (
                        <div className="registration-actions">
                          {editingEntry?.entry.id === entry.id ? (
                            <Link className="secondary-button" href="?edit=1">
                              Tühista muutmine
                            </Link>
                          ) : (
                            <Link
                              className="secondary-button"
                              href={`?edit=1&entryId=${entry.id}`}
                            >
                              Muuda
                            </Link>
                          )}
                          <DeleteRegistrationForm
                            eventId={eventId}
                            sportId={sportId}
                            entryId={entry.id}
                            expectedUpdatedAt={entry.updatedAt.toISOString()}
                            label={teamName}
                          />
                        </div>
                      ) : null}
                      {editingEntry?.entry.id === entry.id ? (
                        <section className="registration-team-edit">
                          <h3>Muuda võistkonda</h3>
                          <p>Muuda võistkonna nime ja liikmeid.</p>
                          {registrationForm}
                        </section>
                      ) : null}
                    </div>
                  </details>
                );
              }
              return (
                <article className="registration-row" key={entry.id}>
                  <div>
                    <strong>
                      {sport.form === "team"
                        ? "Võistkonna nimi: "
                        : "Osaleja: "}
                      {entry.teamName ??
                        entryMembersList[0]?.fullName ??
                        "Nimetu kirje"}
                    </strong>
                    {institutionName ? (
                      <span>Kõrgkool: {institutionName}</span>
                    ) : null}
                    {sport.form === "team" ? (
                      <div className="registration-team-members">
                        <span>Võistkonna liikmed</span>
                        <ol>
                          {entryMembersList.map((member) => (
                            <li key={member.participantId}>
                              <span className="registration-member-order">
                                {member.memberOrder}.
                              </span>
                              <strong>{member.fullName}</strong>
                              <small>
                                ID {member.externalId} · {member.sex} ·{" "}
                                {member.institutionName}
                              </small>
                            </li>
                          ))}
                        </ol>
                      </div>
                    ) : (
                      entryMembersList.map((member) => (
                        <small key={member.participantId}>
                          {member.memberOrder}. {member.fullName},{" "}
                          {member.externalId}, {member.sex},{" "}
                          {member.institutionName}
                        </small>
                      ))
                    )}
                    {entry.registrationWarningCodes.map((warning) => (
                      <p className="row-warning" role="status" key={warning}>
                        {warning === "PARTICIPANT_ALREADY_REGISTERED"
                          ? duplicateMessage(entry.id)
                          : (warningLabels[warning] ?? warning)}
                      </p>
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
                      <DeleteRegistrationForm
                        eventId={eventId}
                        sportId={sportId}
                        entryId={entry.id}
                        label={
                          entry.teamName ??
                          entryMembersList[0]?.fullName ??
                          "Nimetu kirje"
                        }
                      />
                    </div>
                  ) : null}
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
