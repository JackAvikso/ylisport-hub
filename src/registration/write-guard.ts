import { and, eq, gt, ne, sql } from "drizzle-orm";
import {
  entries,
  events,
  publications,
  representativeAssignments,
  results,
  sportLocks,
  sports,
} from "@/db/schema";
import type { Transaction } from "@/results/service";
import { registrationDeadline } from "@/domain/sport";

export class RegistrationConflict extends Error {}

// This lock lasts only for a save transaction, never for a user's editing session.
export async function guardRegistrationWrite(
  tx: Transaction,
  input: {
    eventId: string;
    sportId: string;
    userId: string;
    role: string;
    institutionId?: string;
    entryId?: string;
    expectedUpdatedAt?: string;
    teamName?: string | null;
    resultSessionId?: string;
  },
) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`sport:${input.sportId}`}, 0))`,
  );
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`team-size:${input.sportId}`}, 0))`,
  );
  const [event] = await tx
    .select()
    .from(events)
    .where(eq(events.id, input.eventId))
    .for("share");
  const [sport] = await tx
    .select()
    .from(sports)
    .where(and(eq(sports.id, input.sportId), eq(sports.eventId, input.eventId)))
    .for("share");
  if (
    !event ||
    !sport ||
    event.status === "finished" ||
    (!sport.openToRepresentatives && !input.resultSessionId)
  )
    throw new RegistrationConflict("Registreerimine ei ole muutmiseks avatud.");
  const [resultLock] = await tx
    .select()
    .from(sportLocks)
    .where(
      and(
        eq(sportLocks.sportId, input.sportId),
        gt(sportLocks.expiresAt, new Date()),
      ),
    );
  if (
    input.resultSessionId &&
    (!resultLock ||
      resultLock.ownerUserId !== input.userId ||
      resultLock.sessionId !== input.resultSessionId)
  )
    throw new RegistrationConflict(
      "Sisestuslukk on aegunud või kuulub teisele kasutajale.",
    );
  if (resultLock && !input.resultSessionId)
    throw new RegistrationConflict(
      "Alal sisestatakse praegu tulemusi. Proovi pärast tulemuste sisestamise lõpetamist uuesti.",
    );
  const [publication] = await tx
    .select()
    .from(publications)
    .where(
      and(
        eq(publications.sportId, input.sportId),
        eq(publications.kind, "sport"),
        ne(publications.state, "hidden"),
      ),
    );
  if (publication)
    throw new RegistrationConflict(
      "Avaldatud tulemused tuleb enne registreeringute muutmist avalikust maha võtta.",
    );
  if (input.role === "representative") {
    const [assignment] = await tx
      .select()
      .from(representativeAssignments)
      .where(
        and(
          eq(representativeAssignments.eventId, input.eventId),
          eq(representativeAssignments.userId, input.userId),
        ),
      );
    if (!assignment || assignment.institutionId !== input.institutionId)
      throw new RegistrationConflict(
        "Saad muuta ainult oma kõrgkooli registreeringuid.",
      );
    if (
      !event.representativeRegistrationOpen ||
      sport.registrationPaused ||
      registrationDeadline(sport.startsAt, sport.registrationDeadlineMinutes) <=
        new Date()
    )
      throw new RegistrationConflict(
        "Registreerimine on suletud, peatatud või tähtaeg on möödunud.",
      );
  }
  if (input.entryId) {
    const [entry] = await tx
      .select()
      .from(entries)
      .where(
        and(eq(entries.id, input.entryId), eq(entries.sportId, input.sportId)),
      )
      .for("update");
    if (
      !entry ||
      (input.expectedUpdatedAt &&
        entry.updatedAt.toISOString() !== input.expectedUpdatedAt)
    )
      throw new RegistrationConflict(
        "Registreering on vahepeal muutunud või kustutatud. Värskenda lehte.",
      );
    if (input.role === "representative") {
      const [result] = await tx
        .select()
        .from(results)
        .where(eq(results.entryId, entry.id));
      if (
        entry.representedInstitutionId !== input.institutionId ||
        result?.status !== "missing"
      )
        throw new RegistrationConflict(
          "Tulemusega registreeringut saab muuta ainult administraator või sisestaja.",
        );
    }
  }
  if (input.teamName) {
    const { normalizeSportName } = await import("@/domain/sport");
    const [duplicate] = await tx
      .select()
      .from(entries)
      .where(
        and(
          eq(entries.sportId, input.sportId),
          eq(entries.normalizedTeamName, normalizeSportName(input.teamName)),
          ...(input.entryId ? [ne(entries.id, input.entryId)] : []),
        ),
      );
    if (duplicate)
      throw new RegistrationConflict(
        "Sama nimega võistkond on sellel spordialal juba olemas.",
      );
  }
}
