import { createHash } from "node:crypto";
import { and, asc, eq, gt, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import {
  auditLogs,
  entries,
  entryMembers,
  events,
  exportJobs,
  participants,
  publications,
  results,
  sportLocks,
  sports,
} from "@/db/schema";
import { normalizeSportName, type SportInput } from "@/domain/sport";
import {
  adaptSportResult,
  hasEnteredResult,
} from "@/domain/sport-settings-change";
import {
  checkSportRegistration,
  settingsWarning,
} from "@/domain/sport-registration-check";
import { recalculateSportRankings } from "@/results/service";

export type SettingsChangeState = {
  error?: string;
  success?: string;
  confirmation?: {
    token: string;
    entries: number;
    affectedResults: number;
    problems: string[];
  };
};

export async function changeSportSettings(input: {
  eventId: string;
  sportId: string;
  actorId: string;
  settings: SportInput;
  confirmation: string;
}): Promise<SettingsChangeState> {
  return getDatabase().transaction(async (tx) => {
    const { eventId, sportId, settings } = input;
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`sport:${sportId}`}, 0))`,
    );
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${`publication:sport:${sportId}`}))`,
    );
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`team-size:${sportId}`}, 0))`,
    );
    const [sport] = await tx
      .select()
      .from(sports)
      .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
      .for("update");
    if (!sport) return { error: "Spordiala ei leitud." };
    const [event] = await tx
      .select()
      .from(events)
      .where(eq(events.id, eventId));
    if (!event || event.status === "finished")
      return { error: "Lõpetatud ürituse seadeid ei saa muuta." };
    const [published] = await tx
      .select()
      .from(publications)
      .where(
        and(
          eq(publications.sportId, sportId),
          ne(publications.state, "hidden"),
        ),
      )
      .limit(1);
    if (published)
      return {
        error: "Võta ala tulemused enne seadete muutmist avalikust maha.",
      };
    if (
      sport.resultLifecycle === "editing" ||
      sport.resultLifecycle === "final"
    )
      return {
        error:
          "Enne seadete muutmist ava vajadusel tulemused muutmiseks ja vajuta „Peata sisestamine”.",
      };
    const [lock] = await tx
      .select()
      .from(sportLocks)
      .where(
        and(
          eq(sportLocks.sportId, sportId),
          gt(sportLocks.expiresAt, new Date()),
        ),
      )
      .limit(1);
    if (lock)
      return {
        error:
          "Sulge kõigepealt ala registreeringute või tulemuste sisestamine.",
      };
    const registrations = await tx
      .select()
      .from(entries)
      .where(eq(entries.sportId, sportId))
      .orderBy(asc(entries.id))
      .for("update");
    if (registrations.length && sport.form !== settings.form)
      return {
        error:
          "Individuaal- ja võistkonnaarvestuse vahel vahetamine vajab olemasolevate registreeringute eraldi jaotamist. Teisi seadeid saad muuta registreeringuid kustutamata; võistkondi ega nende tulemusi automaatselt ei jagata.",
      };
    const ids = registrations.map((e) => e.id);
    const oldResults = ids.length
      ? await tx
          .select()
          .from(results)
          .where(inArray(results.entryId, ids))
          .orderBy(asc(results.id))
          .for("update")
      : [];
    const members = ids.length
      ? await tx
          .select({
            entryId: entryMembers.entryId,
            id: participants.id,
            fullName: participants.fullName,
            sex: participants.sex,
            institutionId: participants.institutionId,
          })
          .from(entryMembers)
          .innerJoin(
            participants,
            eq(participants.id, entryMembers.participantId),
          )
          .where(inArray(entryMembers.entryId, ids))
          .orderBy(asc(entryMembers.entryId), asc(participants.id))
      : [];
    const checks = registrations.map((entry) => ({
      entry,
      ...checkSportRegistration(
        settings,
        members.filter((m) => m.entryId === entry.id),
        entry.representedInstitutionId,
      ),
    }));
    const adaptations = oldResults.map((row) => ({
      row,
      ...adaptSportResult(sport, settings, row),
    }));
    const affectedResults = adaptations.filter(
      (a) => a.destructive && hasEnteredResult(a.row),
    ).length;
    const problems = checks
      .filter((c) => c.entry.status !== "withdrawn" && c.problems.length)
      .map(
        (c) =>
          `${c.entry.teamName ?? members.find((m) => m.entryId === c.entry.id)?.fullName ?? c.entry.id}: ${c.problems.join("; ")}.`,
      );
    const token = createHash("sha256")
      .update(
        JSON.stringify({ sport, settings, registrations, oldResults, members }),
      )
      .digest("hex");
    if ((affectedResults || problems.length) && input.confirmation !== token)
      return {
        confirmation: {
          token,
          entries: registrations.length,
          affectedResults,
          problems,
        },
        error: input.confirmation
          ? "Andmed on vahepeal muutunud. Vaata mõju uuesti üle."
          : undefined,
      };
    const { startsAt: _startsAt, ...baseSettings } = settings;
    void _startsAt; // Schedule has its own deadline/reopening confirmation flow.
    const [updated] = await tx
      .update(sports)
      .set({
        ...baseSettings,
        tournamentUrl: settings.tournamentUrl || null,
        normalizedName: normalizeSportName(settings.name),
        updatedAt: new Date(),
      })
      .where(eq(sports.id, sportId))
      .returning();
    for (const { row, values } of adaptations)
      await tx
        .update(results)
        .set({
          ...values,
          rankFrom: null,
          rankTo: null,
          performancePoints: null,
          version: sql`${results.version} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(results.id, row.id));
    for (const check of checks) {
      const warnings = check.entry.registrationWarningCodes.filter(
        (code) => code !== settingsWarning && code !== "INVALID_SEX_CATEGORY",
      );
      if (check.problems.length) warnings.push(settingsWarning);
      if (!check.category) warnings.push("INVALID_SEX_CATEGORY");
      await tx
        .update(entries)
        .set({
          category: check.category ?? check.entry.category,
          registrationWarningCodes: warnings,
          updatedAt: new Date(),
        })
        .where(eq(entries.id, check.entry.id));
    }
    await recalculateSportRankings(tx, updated);
    await tx
      .update(exportJobs)
      .set({ invalidatedAt: new Date() })
      .where(
        and(
          eq(exportJobs.eventId, eventId),
          or(eq(exportJobs.sportId, sportId), isNull(exportJobs.sportId)),
        ),
      );
    await tx
      .insert(auditLogs)
      .values({
        eventId,
        actorUserId: input.actorId,
        action: "sport.settings_updated",
        entityType: "sport",
        entityId: sportId,
        previousValue: { sport, results: oldResults, entries: registrations },
        nextValue: { sport: updated, affectedResults, problems },
      });
    return {
      success: `Seaded salvestatud. ${registrations.length} registreeringut säilis. Järjestus ja punktid arvutati uuesti.${problems.length ? ` ${problems.length} registreeringut vajab parandamist.` : ""}`,
    };
  });
}
