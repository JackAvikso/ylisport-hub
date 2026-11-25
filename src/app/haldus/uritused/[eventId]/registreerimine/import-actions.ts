"use server";

import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireEventAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  auditLogs,
  entries,
  entryMembers,
  events,
  exportJobs,
  institutions,
  participants,
  registrationLimits,
  results,
  sports,
} from "@/db/schema";
import { availableTeamName, parseTeamImport } from "@/domain/team-import";
import { deriveEntryCategory } from "@/domain/registration";
import { normalizeSportName } from "@/domain/sport";
import { guardRegistrationWrite } from "@/registration/write-guard";
import { recalculateSportRankings } from "@/results/service";

export type TeamImportState = { error?: string; success?: string };
export async function importTeamsAction(
  _state: TeamImportState,
  formData: FormData,
): Promise<TeamImportState> {
  const eventId = String(formData.get("eventId") ?? "");
  const access = await requireEventAdmin(eventId);
  const file = formData.get("file");
  if (
    !(file instanceof File) ||
    !file.size ||
    !file.name.toLowerCase().endsWith(".xlsx")
  )
    return { error: "Vali .xlsx-vormingus Exceli fail." };
  if (file.size > 10 * 1024 * 1024)
    return { error: "Fail võib olla kuni 10 MB." };
  try {
    const rows = await parseTeamImport(await file.arrayBuffer());
    const db = getDatabase();
    const outcome = await db.transaction(async (tx) => {
      const [event] = await tx
        .select()
        .from(events)
        .where(eq(events.id, eventId))
        .for("share");
      if (!event || event.status === "finished")
        throw new Error("Lõpetatud üritust ei saa muuta.");
      const [schools, sportRows, existingParticipants] = await Promise.all([
        tx.select().from(institutions).where(eq(institutions.eventId, eventId)),
        tx.select().from(sports).where(eq(sports.eventId, eventId)),
        tx.select().from(participants).where(eq(participants.eventId, eventId)),
      ]);
      const key = (s: string) =>
        s.trim().toLocaleLowerCase("et-EE").replace(/\s+/g, " ");
      const groups = new Map<
        string,
        {
          school: (typeof schools)[number];
          sport: (typeof sportRows)[number];
          name: string;
          members: typeof rows;
        }
      >();
      const seenIds = new Map<
        string,
        { fullName: string; schoolId: string; sex: string }
      >();
      for (const row of rows) {
        const matches = schools.filter(
          (s) => key(s.shortName) === key(row.school),
        );
        if (matches.length !== 1)
          throw new Error(
            `Rida ${row.row}: kõrgkooli lühend „${row.school}“ ei ole üheselt leitav.`,
          );
        const school = matches[0];
        const matchesSport = sportRows.filter(
          (s) => key(s.name) === key(row.sport),
        );
        if (matchesSport.length !== 1 || matchesSport[0].form !== "team")
          throw new Error(
            `Rida ${row.row}: võistkondlikku spordiala „${row.sport}“ ei leitud.`,
          );
        const sport = matchesSport[0];
        const prior = seenIds.get(row.externalId);
        if (
          prior &&
          (key(prior.fullName) !== key(row.fullName) ||
            prior.schoolId !== school.id ||
            prior.sex !== row.sex)
        )
          throw new Error(
            `Rida ${row.row}: sama ID andmed on failis vastuolulised.`,
          );
        seenIds.set(row.externalId, {
          fullName: row.fullName,
          schoolId: school.id,
          sex: row.sex,
        });
        const found = existingParticipants.filter(
          (p) => p.externalId === row.externalId,
        );
        if (
          found.length > 1 ||
          (found.length &&
            (key(found[0].fullName ?? "") !== key(row.fullName) ||
              found[0].institutionId !== school.id ||
              found[0].sex !== row.sex))
        )
          throw new Error(
            `Rida ${row.row}: ID ${row.externalId} olemasolevad osalejaandmed ei ühti.`,
          );
        const groupKey = JSON.stringify([
          school.id,
          sport.id,
          normalizeSportName(row.team),
        ]);
        const group = groups.get(groupKey) ?? {
          school,
          sport,
          name: row.team,
          members: [],
        };
        if (group.members.some((m) => m.externalId === row.externalId))
          throw new Error(
            `Rida ${row.row}: osaleja on samas võistkonnas juba kirjas.`,
          );
        group.members.push(row);
        groups.set(groupKey, group);
      }
      const selectedSports = [
        ...new Map(
          [...groups.values()].map((g) => [g.sport.id, g.sport]),
        ).values(),
      ].sort((a, b) => a.id.localeCompare(b.id));
      for (const sport of selectedSports)
        await guardRegistrationWrite(tx, {
          eventId,
          sportId: sport.id,
          userId: access.user.id,
          role: access.role,
        });
      const participantMap = new Map(
        existingParticipants
          .filter((p) => p.externalId)
          .map((p) => [p.externalId!, p]),
      );
      for (const [externalId, info] of seenIds) {
        if (!participantMap.has(externalId)) {
          const [created] = await tx
            .insert(participants)
            .values({
              eventId,
              externalId,
              fullName: info.fullName,
              institutionId: info.schoolId,
              sex: info.sex as "M" | "N",
            })
            .returning();
          participantMap.set(externalId, created);
        }
      }
      let renamed = 0;
      for (const group of groups.values()) {
        const members = group.members.map((r) =>
          participantMap.get(r.externalId)!,
        );
        const category = deriveEntryCategory(
          group.sport.sexMode,
          members.map((m) => m.sex!),
        );
        const warnings: string[] = [];
        if (!category)
          warnings.push(
            "Liikmete sugu ei sobi meeste ja naiste eraldi arvestusse.",
          );
        if (
          members.length < (group.sport.teamMinSize ?? 2) ||
          members.length > (group.sport.teamMaxSize ?? 50)
        )
          warnings.push(
            `Võistkonnas peab olema ${group.sport.teamMinSize ?? 2}–${group.sport.teamMaxSize ?? 50} liiget; failis on ${members.length}.`,
          );
        if (
          members.filter((m) => m.sex === "N").length <
          (group.sport.teamMinWomen ?? 0)
        )
          warnings.push(
            `Võistkonnas peab olema vähemalt ${group.sport.teamMinWomen} naisosalejat.`,
          );
        const chosenCategory = category ?? "mixed";
        const [limit] = await tx
          .select()
          .from(registrationLimits)
          .where(
            and(
              eq(registrationLimits.sportId, group.sport.id),
              eq(registrationLimits.institutionId, group.school.id),
              eq(registrationLimits.category, chosenCategory),
            ),
          )
          .limit(1);
        const existing = await tx
          .select()
          .from(entries)
          .where(eq(entries.sportId, group.sport.id));
        if (
          existing.filter(
            (e) =>
              e.representedInstitutionId === group.school.id &&
              e.category === chosenCategory &&
              e.status !== "withdrawn",
          ).length >= (limit?.maximumEntries ?? 0)
        )
          warnings.push("REGISTRATION_LIMIT_EXCEEDED");
        const duplicates = await tx
          .select({ id: entryMembers.participantId })
          .from(entryMembers)
          .innerJoin(entries, eq(entries.id, entryMembers.entryId))
          .where(
            and(
              eq(entries.sportId, group.sport.id),
              inArray(
                entryMembers.participantId,
                members.map((m) => m.id),
              ),
            ),
          );
        if (duplicates.length) warnings.push("PARTICIPANT_ALREADY_REGISTERED");
        const names = new Set(
          existing
            .map((e) => e.normalizedTeamName)
            .filter((name): name is string => !!name),
        );
        const chosenName = availableTeamName(group.name, names);
        const name = chosenName.name;
        if (chosenName.renamed) {
          renamed++;
          warnings.push("TEAM_NAME_REPLACED");
        }
        const [entry] = await tx
          .insert(entries)
          .values({
            sportId: group.sport.id,
            kind: "team",
            teamName: name,
            normalizedTeamName: normalizeSportName(name),
            representedInstitutionId: group.school.id,
            category: chosenCategory,
            status: "registered",
            registeredByUserId: access.user.id,
            registrationWarningCodes: warnings,
          })
          .returning();
        await tx.insert(entryMembers).values(
          members.map((m, i) => ({
            entryId: entry.id,
            participantId: m.id,
            memberOrder: i + 1,
          })),
        );
        await tx
          .insert(results)
          .values({ entryId: entry.id, status: "missing" });
        await tx.insert(auditLogs).values({
          eventId,
          actorUserId: access.user.id,
          action: "registration.created",
          entityType: "entry",
          entityId: entry.id,
          nextValue: {
            source: "excel",
            originalTeamName: group.name,
            warnings,
          },
        });
      }
      for (const sport of selectedSports) {
        await recalculateSportRankings(tx, sport);
        await tx
          .update(sports)
          .set({
            settingsLocked: true,
            resultLifecycle:
              sport.resultLifecycle === "empty" ||
              sport.resultLifecycle === "final"
                ? "editing"
                : sport.resultLifecycle,
            updatedAt: new Date(),
          })
          .where(eq(sports.id, sport.id));
        await tx
          .update(exportJobs)
          .set({ invalidatedAt: new Date() })
          .where(
            and(
              eq(exportJobs.eventId, eventId),
              or(eq(exportJobs.sportId, sport.id), isNull(exportJobs.sportId)),
            ),
          );
      }
      return { teams: groups.size, members: rows.length, renamed };
    });
    revalidatePath(`/haldus/uritused/${eventId}/registreerimine`);
    revalidatePath(`/haldus/uritused/${eventId}/osalejad`);
    return {
      success: `Imporditi ${outcome.teams} võistkonda ja ${outcome.members} liikmerida. Asendatud nimesid: ${outcome.renamed}.`,
    };
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Faili importimine ebaõnnestus.",
    };
  }
}
