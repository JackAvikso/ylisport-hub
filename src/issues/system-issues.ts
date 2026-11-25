import { createHash } from "node:crypto";
import { effectiveRegistrationWarnings } from "@/registration/effective-warnings";
import { and, eq, inArray, ne } from "drizzle-orm";
import type { CurrentUser } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  entries,
  entryMembers,
  events,
  eventUsers,
  participants,
  resultImportErrors,
  sports,
} from "@/db/schema";

export type SystemIssue = {
  key: string;
  eventId: string;
  eventName: string;
  sportId: string | null;
  sportName: string | null;
  source: string;
  title: string;
  description: string;
  href: string;
  sourceResolvedAt: Date | null;
};

export function systemIssueSubject(
  issue: Pick<SystemIssue, "source" | "description">,
): {
  label: string;
  detail: string;
} {
  const { source, description } = issue;
  const separator = description.indexOf(": ");
  if (source === "registration") {
    if (separator < 0) return { label: "Registreering", detail: description };
    const subject = description.slice(0, separator);
    const message = description.slice(separator + 2);
    return subject === "Osaleja"
      ? { label: "Registreering", detail: message }
      : { label: "Võistkonna nimi", detail: `${subject} — ${message}` };
  }
  if (source === "participant-import") {
    if (separator < 0) return { label: "Osaleja", detail: description };
    return {
      label: "Osaleja",
      detail: `${description.slice(0, separator)} — ${description.slice(separator + 2)}`,
    };
  }
  if (source === "duplicate") return { label: "Osaleja", detail: description };
  if (source === "result-import")
    return { label: "Tulemuste impordirida", detail: description };
  return { label: "Teade", detail: description };
}

const warningLabels: Record<string, string> = {
  TEAM_NAME_REPLACED: "Võistkonna nimi oli kasutusel ja asendati.",
  SPORT_SETTINGS_CONFLICT:
    "Registreering ei vasta muudetud ala seadetele. Kontrolli liikmete arvu, sugu ja kõrgkoole.",
  MEMBER_FROM_OTHER_INSTITUTION: "Võistkonnas on teise kõrgkooli liige.",
  REGISTRATION_LIMIT_EXCEEDED: "Registreerimislimiit on ületatud.",
  INVALID_SEX_CATEGORY: "Osaleja soo muutus ei sobi M/N eraldi arvestusse.",
};

function digest(value: unknown): string {
  return createHash("sha256")
    .update(JSON.stringify(value))
    .digest("hex")
    .slice(0, 16);
}

export function duplicateParticipationIssues(
  rows: Array<{
    eventId: string;
    eventName: string;
    sportId: string;
    sportName: string;
    sportForm: string;
    entryId: string;
    participantId: string;
    externalId: string | null;
    fullName: string | null;
  }>,
): SystemIssue[] {
  const groups = new Map<string, typeof rows>();
  for (const row of rows) {
    const key = `${row.sportId}:${row.participantId}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return [...groups.values()].flatMap((group) => {
    const entryIds = [...new Set(group.map((row) => row.entryId))].sort();
    if (entryIds.length < 2) return [];
    const first = group[0];
    const person = first.fullName || first.externalId || "Nimetu osaleja";
    return [
      {
        key: `duplicate:${first.sportId}:${first.participantId}:${digest(entryIds)}`,
        eventId: first.eventId,
        eventName: first.eventName,
        sportId: first.sportId,
        sportName: first.sportName,
        source: "duplicate",
        title: "Topeltosalus",
        description: `${person}${first.externalId ? ` (ID ${first.externalId})` : ""} on samal spordialal ${entryIds.length} ${first.sportForm === "team" ? "võistkonnas" : "registreeringus"}. Mõlemad tulemused on lubatud.`,
        href: `/haldus/uritused/${first.eventId}/tulemused/${first.sportId}`,
        sourceResolvedAt: null,
      },
    ];
  });
}

export async function staffEventIds(user: CurrentUser): Promise<string[]> {
  const db = getDatabase();
  if (user.isSystemAdmin) {
    return (await db.select({ id: events.id }).from(events)).map(
      (row) => row.id,
    );
  }
  return (
    await db
      .select({ id: eventUsers.eventId })
      .from(eventUsers)
      .where(
        and(
          eq(eventUsers.userId, user.id),
          ne(eventUsers.role, "representative"),
        ),
      )
  ).map((row) => row.id);
}

export async function loadSystemIssues(
  eventIds: string[],
): Promise<SystemIssue[]> {
  if (!eventIds.length) return [];
  const db = getDatabase();
  const [registrations, members, participantRows, imports] = await Promise.all([
    db
      .select({
        id: entries.id,
        eventId: events.id,
        eventName: events.name,
        sportId: sports.id,
        sportName: sports.name,
        status: entries.status,
        teamName: entries.teamName,
        warningCodes: effectiveRegistrationWarnings(),
      })
      .from(entries)
      .innerJoin(sports, eq(entries.sportId, sports.id))
      .innerJoin(events, eq(sports.eventId, events.id))
      .where(inArray(events.id, eventIds)),
    db
      .select({
        eventId: events.id,
        eventName: events.name,
        sportId: sports.id,
        sportName: sports.name,
        sportForm: sports.form,
        entryId: entries.id,
        participantId: participants.id,
        externalId: participants.externalId,
        fullName: participants.fullName,
      })
      .from(entryMembers)
      .innerJoin(entries, eq(entryMembers.entryId, entries.id))
      .innerJoin(sports, eq(entries.sportId, sports.id))
      .innerJoin(events, eq(sports.eventId, events.id))
      .innerJoin(participants, eq(entryMembers.participantId, participants.id))
      .where(inArray(events.id, eventIds)),
    db
      .select({
        id: participants.id,
        eventId: events.id,
        eventName: events.name,
        externalId: participants.externalId,
        fullName: participants.fullName,
        errors: participants.importErrors,
      })
      .from(participants)
      .innerJoin(events, eq(participants.eventId, events.id))
      .where(
        and(
          inArray(events.id, eventIds),
          eq(participants.hasImportError, true),
        ),
      ),
    db
      .select({
        id: resultImportErrors.id,
        eventId: events.id,
        eventName: events.name,
        sportId: sports.id,
        sportName: sports.name,
        row: resultImportErrors.sourceRow,
        errors: resultImportErrors.errors,
        resolvedAt: resultImportErrors.resolvedAt,
      })
      .from(resultImportErrors)
      .innerJoin(sports, eq(resultImportErrors.sportId, sports.id))
      .innerJoin(events, eq(sports.eventId, events.id))
      .where(inArray(events.id, eventIds)),
  ]);

  const issues: SystemIssue[] = [];
  for (const row of registrations) {
    const base = `/haldus/uritused/${row.eventId}/registreerimine/${row.sportId}?edit=1&entryId=${row.id}`;
    for (const code of row.warningCodes ?? []) {
      // Duplicate participation is derived from current members, so stale stored warnings do not linger.
      if (code === "PARTICIPANT_ALREADY_REGISTERED") continue;
      issues.push({
        key: `registration:${row.id}:${code}`,
        eventId: row.eventId,
        eventName: row.eventName,
        sportId: row.sportId,
        sportName: row.sportName,
        source: "registration",
        title: "Registreeringu hoiatus",
        description: `${row.teamName || "Osaleja"}: ${warningLabels[code] ?? code}`,
        href: base,
        sourceResolvedAt: null,
      });
    }
    if (row.status === "incomplete")
      issues.push({
        key: `incomplete:${row.id}`,
        eventId: row.eventId,
        eventName: row.eventName,
        sportId: row.sportId,
        sportName: row.sportName,
        source: "registration",
        title: "Puudulik registreering",
        description: `${row.teamName || "Osaleja"}: registreering on puudulik.`,
        href: base,
        sourceResolvedAt: null,
      });
  }
  issues.push(...duplicateParticipationIssues(members));
  for (const row of participantRows)
    issues.push({
      key: `participant-import:${row.id}:${digest(row.errors)}`,
      eventId: row.eventId,
      eventName: row.eventName,
      sportId: null,
      sportName: null,
      source: "participant-import",
      title: "Osaleja impordi viga",
      description: `${row.fullName || row.externalId || "Osaleja"}: ${row.errors.join("; ") || "Andmed vajavad kontrolli."}`,
      href: `/haldus/uritused/${row.eventId}/osalejad/${row.id}`,
      sourceResolvedAt: null,
    });
  for (const row of imports)
    issues.push({
      key: `result-import:${row.id}`,
      eventId: row.eventId,
      eventName: row.eventName,
      sportId: row.sportId,
      sportName: row.sportName,
      source: "result-import",
      title: `Tulemuste impordi rida ${row.row}`,
      description: row.errors.join("; ") || "Impordirida vajab kontrolli.",
      href: `/haldus/uritused/${row.eventId}/tulemused/${row.sportId}`,
      sourceResolvedAt: row.resolvedAt,
    });
  return issues;
}
