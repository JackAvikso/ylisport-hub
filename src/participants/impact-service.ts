import { resolveTeamSchool, teamWomenError } from "@/domain/team-composition";
import { and, count, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import {
  auditLogs,
  entries,
  entryMembers,
  exportJobs,
  participants,
  publications,
  results,
  sportLocks,
  sports,
  users,
} from "@/db/schema";
import { deriveEntryCategory } from "@/domain/registration";
import { canRemoveTeamMember } from "@/domain/participant-impact";
import { recalculateSportRankings } from "@/results/service";
import { recomputeParticipantErrors } from "./service";

export type ParticipantImpact = {
  participant: typeof participants.$inferSelect;
  sports: Array<{
    sportId: string;
    sportName: string;
    lifecycle: "empty" | "editing" | "locked" | "final";
    entries: number;
    results: number;
  }>;
  activeLocks: Array<{ sportId: string; sportName: string; username: string }>;
  entryIds: Array<{
    entryId: string;
    kind: "individual" | "team";
    sportId: string;
  }>;
};

export class ParticipantLockedError extends Error {
  constructor(public readonly locks: ParticipantImpact["activeLocks"]) {
    super(
      `Muudatus on blokeeritud: ${locks.map((lock) => `${lock.sportName} (${lock.username})`).join(", ")}.`,
    );
  }
}

export async function getParticipantImpact(
  eventId: string,
  participantId: string,
): Promise<ParticipantImpact | null> {
  const db = getDatabase();
  const [participant] = await db
    .select()
    .from(participants)
    .where(
      and(
        eq(participants.id, participantId),
        eq(participants.eventId, eventId),
      ),
    )
    .limit(1);
  if (!participant) return null;

  const memberships = await db
    .select({
      entryId: entries.id,
      kind: entries.kind,
      sportId: sports.id,
      sportName: sports.name,
      lifecycle: sports.resultLifecycle,
      resultId: results.id,
      lockExpiresAt: sportLocks.expiresAt,
      lockUsername: users.username,
    })
    .from(entryMembers)
    .innerJoin(entries, eq(entries.id, entryMembers.entryId))
    .innerJoin(sports, eq(sports.id, entries.sportId))
    .leftJoin(results, eq(results.entryId, entries.id))
    .leftJoin(sportLocks, eq(sportLocks.sportId, sports.id))
    .leftJoin(users, eq(users.id, sportLocks.ownerUserId))
    .where(
      and(
        eq(entryMembers.participantId, participantId),
        eq(sports.eventId, eventId),
      ),
    );

  const bySport = new Map<string, ParticipantImpact["sports"][number]>();
  const activeLocks = new Map<
    string,
    ParticipantImpact["activeLocks"][number]
  >();
  const now = new Date();
  for (const row of memberships) {
    const summary = bySport.get(row.sportId) ?? {
      sportId: row.sportId,
      sportName: row.sportName,
      lifecycle: row.lifecycle,
      entries: 0,
      results: 0,
    };
    summary.entries += 1;
    if (row.resultId) summary.results += 1;
    bySport.set(row.sportId, summary);
    if (row.lockExpiresAt && row.lockExpiresAt > now) {
      activeLocks.set(row.sportId, {
        sportId: row.sportId,
        sportName: row.sportName,
        username: row.lockUsername ?? "teine kasutaja",
      });
    }
  }

  return {
    participant,
    sports: [...bySport.values()],
    activeLocks: [...activeLocks.values()],
    entryIds: memberships.map((row) => ({
      entryId: row.entryId,
      kind: row.kind,
      sportId: row.sportId,
    })),
  };
}

export async function updateParticipantWithImpact(input: {
  eventId: string;
  participantId: string;
  actorUserId: string;
  externalId: string | null;
  fullName: string | null;
  sex: "M" | "N" | null;
  institutionId: string | null;
  comment: string | null;
}): Promise<void> {
  const impact = await getParticipantImpact(input.eventId, input.participantId);
  if (!impact) throw new Error("Osalejat ei leitud.");

  const idChanged = impact.participant.externalId !== input.externalId;
  const sexChanged = impact.participant.sex !== input.sex;
  const institutionChanged =
    impact.participant.institutionId !== input.institutionId;
  if (
    (idChanged || sexChanged || institutionChanged) &&
    impact.activeLocks.length > 0
  ) {
    throw new ParticipantLockedError(impact.activeLocks);
  }

  if (input.externalId) {
    const [duplicate] = await getDatabase()
      .select({ id: participants.id })
      .from(participants)
      .where(
        and(
          eq(participants.eventId, input.eventId),
          eq(participants.externalId, input.externalId),
          ne(participants.id, input.participantId),
        ),
      )
      .limit(1);
    if (duplicate) throw new Error("Selle ID-ga osaleja on juba olemas.");
  }

  const db = getDatabase();
  const sportIds = impact.sports.map((sport) => sport.sportId);
  const reopenFinal = sexChanged || institutionChanged;
  await db.transaction(async (tx) => {
    await tx
      .update(participants)
      .set({
        externalId: input.externalId,
        fullName: input.fullName,
        sex: input.sex,
        institutionId: input.institutionId,
        comment: input.comment,
        updatedAt: new Date(),
      })
      .where(eq(participants.id, input.participantId));
    if (sexChanged || institutionChanged) {
      for (const entryId of new Set(
        impact.entryIds.map((entry) => entry.entryId),
      )) {
        const [entry] = await tx
          .select({
            sexMode: sports.sexMode,
            form: sports.form,
            teamMinWomen: sports.teamMinWomen,
            allowMixedInstitutions: sports.allowMixedInstitutions,
            representedInstitutionId: entries.representedInstitutionId,
            warnings: entries.registrationWarningCodes,
          })
          .from(entries)
          .innerJoin(sports, eq(sports.id, entries.sportId))
          .where(eq(entries.id, entryId))
          .limit(1);
        if (!entry) continue;
        const memberRows = await tx
          .select({
            sex: participants.sex,
            institutionId: participants.institutionId,
          })
          .from(entryMembers)
          .innerJoin(
            participants,
            eq(participants.id, entryMembers.participantId),
          )
          .where(eq(entryMembers.entryId, entryId));
        if (institutionChanged) {
          const choice = resolveTeamSchool(
            entry,
            memberRows,
            entry.representedInstitutionId ?? "",
          );
          if (
            choice.error ||
            (entry.form === "team" &&
              choice.institutionId !== entry.representedInstitutionId)
          )
            throw new Error(
              choice.error ?? "Muuda esmalt võistkonna kooli ja koosseisu.",
            );
        }
        const womenError = teamWomenError(entry, memberRows);
        if (womenError) throw new Error(womenError);
        const category = memberRows.every((member) => member.sex)
          ? deriveEntryCategory(
              entry.sexMode,
              memberRows.map((member) => member.sex!),
            )
          : null;
        const warnings = entry.warnings.filter(
          (warning) => warning !== "INVALID_SEX_CATEGORY",
        );
        if (!category) warnings.push("INVALID_SEX_CATEGORY");
        await tx
          .update(entries)
          .set({
            ...(category ? { category } : {}),
            ...(institutionChanged && entry.form === "individual"
              ? { representedInstitutionId: input.institutionId }
              : {}),
            registrationWarningCodes: warnings,
            updatedAt: new Date(),
          })
          .where(eq(entries.id, entryId));
      }
    }
    await tx.insert(auditLogs).values({
      eventId: input.eventId,
      actorUserId: input.actorUserId,
      action: "participant.updated",
      entityType: "participant",
      entityId: input.participantId,
      previousValue: {
        externalId: impact.participant.externalId,
        fullName: impact.participant.fullName,
        sex: impact.participant.sex,
        institutionId: impact.participant.institutionId,
        comment: impact.participant.comment,
      },
      nextValue: {
        externalId: input.externalId,
        fullName: input.fullName,
        sex: input.sex,
        institutionId: input.institutionId,
        comment: input.comment,
      },
    });
    if (sportIds.length > 0) {
      const affectedSports = await tx
        .select()
        .from(sports)
        .where(inArray(sports.id, sportIds));
      for (const sport of affectedSports)
        await recalculateSportRankings(tx, sport);
      if (reopenFinal) {
        await tx
          .update(sports)
          .set({ resultLifecycle: "editing", updatedAt: new Date() })
          .where(
            and(
              inArray(sports.id, sportIds),
              eq(sports.resultLifecycle, "final"),
            ),
          );
        await tx
          .update(publications)
          .set({
            state: "hidden",
            snapshot: null,
            version: sql`${publications.version} + 1`,
            updatedAt: new Date(),
          })
          .where(
            and(
              inArray(publications.sportId, sportIds),
              eq(publications.kind, "sport"),
            ),
          );
      } else {
        await tx
          .update(publications)
          .set({
            snapshot: null,
            version: sql`${publications.version} + 1`,
            updatedAt: new Date(),
          })
          .where(
            and(
              inArray(publications.sportId, sportIds),
              eq(publications.kind, "sport"),
            ),
          );
      }
      await tx
        .update(exportJobs)
        .set({ invalidatedAt: new Date() })
        .where(
          and(
            eq(exportJobs.eventId, input.eventId),
            or(
              inArray(exportJobs.sportId, sportIds),
              isNull(exportJobs.sportId),
            ),
          ),
        );
    }
  });

  await recomputeParticipantErrors(input.eventId);
}

export async function deleteParticipantWithImpact(input: {
  eventId: string;
  participantId: string;
  actorUserId: string;
}): Promise<void> {
  const impact = await getParticipantImpact(input.eventId, input.participantId);
  if (!impact) throw new Error("Osalejat ei leitud.");
  if (impact.activeLocks.length > 0)
    throw new ParticipantLockedError(impact.activeLocks);

  const db = getDatabase();
  const sportIds = impact.sports.map((sport) => sport.sportId);
  await db.transaction(async (tx) => {
    const uniqueEntries = new Map(
      impact.entryIds.map((entry) => [entry.entryId, entry]),
    );
    for (const entry of uniqueEntries.values()) {
      if (entry.kind === "individual") {
        await tx.delete(entries).where(eq(entries.id, entry.entryId));
        continue;
      }
      const [[{ members: currentMembers }], [sport]] = await Promise.all([
        tx
          .select({ members: count() })
          .from(entryMembers)
          .where(eq(entryMembers.entryId, entry.entryId)),
        tx
          .select({
            teamMinSize: sports.teamMinSize,
            teamMinWomen: sports.teamMinWomen,
            form: sports.form,
            name: sports.name,
          })
          .from(sports)
          .where(eq(sports.id, entry.sportId))
          .limit(1),
      ]);
      if (!canRemoveTeamMember(currentMembers, sport?.teamMinSize ?? 2))
        throw new Error(
          `Osalejat ei saa kustutada: ala ${sport?.name ?? "võistkond"} võistkond jääks alla lubatud miinimumi. Muuda või eemalda esmalt võistkond.`,
        );
      if (sport) {
        const remaining = await tx
          .select({
            sex: participants.sex,
            institutionId: participants.institutionId,
          })
          .from(entryMembers)
          .innerJoin(
            participants,
            eq(participants.id, entryMembers.participantId),
          )
          .where(
            and(
              eq(entryMembers.entryId, entry.entryId),
              ne(entryMembers.participantId, input.participantId),
            ),
          );
        const [owner] = await tx
          .select({ id: entries.representedInstitutionId })
          .from(entries)
          .where(eq(entries.id, entry.entryId));
        if (
          owner?.id &&
          !remaining.some((member) => member.institutionId === owner.id)
        )
          throw new Error(
            "Tiimi peab jääma vähemalt üks tema kõrgkooli osaleja.",
          );
        const womenError = teamWomenError(sport, remaining);
        if (womenError) throw new Error(sport.name + ": " + womenError);
      }
      await tx
        .delete(entryMembers)
        .where(
          and(
            eq(entryMembers.entryId, entry.entryId),
            eq(entryMembers.participantId, input.participantId),
          ),
        );
      await tx
        .update(entries)
        .set({ status: "registered", updatedAt: new Date() })
        .where(eq(entries.id, entry.entryId));
    }
    await tx
      .delete(participants)
      .where(eq(participants.id, input.participantId));
    await tx.insert(auditLogs).values({
      eventId: input.eventId,
      actorUserId: input.actorUserId,
      action: "participant.deleted",
      entityType: "participant",
      entityId: input.participantId,
      previousValue: {
        externalId: impact.participant.externalId,
        fullName: impact.participant.fullName,
        sex: impact.participant.sex,
        institutionId: impact.participant.institutionId,
        affectedSports: impact.sports.map((sport) => sport.sportName),
      },
    });
    if (sportIds.length > 0) {
      const affectedSports = await tx
        .select()
        .from(sports)
        .where(inArray(sports.id, sportIds));
      for (const sport of affectedSports)
        await recalculateSportRankings(tx, sport);
      await tx
        .update(sports)
        .set({ resultLifecycle: "editing", updatedAt: new Date() })
        .where(
          and(
            inArray(sports.id, sportIds),
            eq(sports.resultLifecycle, "final"),
          ),
        );
      await tx
        .update(publications)
        .set({
          state: "hidden",
          snapshot: null,
          version: sql`${publications.version} + 1`,
          updatedAt: new Date(),
        })
        .where(
          and(
            inArray(publications.sportId, sportIds),
            eq(publications.kind, "sport"),
          ),
        );
      await tx
        .update(exportJobs)
        .set({ invalidatedAt: new Date() })
        .where(
          and(
            eq(exportJobs.eventId, input.eventId),
            or(
              inArray(exportJobs.sportId, sportIds),
              isNull(exportJobs.sportId),
            ),
          ),
        );
    }
  });

  await recomputeParticipantErrors(input.eventId);
}
