"use server";
import { resolveTeamSchool, teamWomenError } from "@/domain/team-composition";

import { and, count, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  requireEventRegistrationEditor,
  requireEventAdmin,
} from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  auditLogs,
  entries,
  entryMembers,
  events,
  exportJobs,
  institutions,
  participants,
  publications,
  registrationLimits,
  representativeAssignments,
  results,
  sports,
} from "@/db/schema";
import {
  deriveEntryCategory,
  registrationAvailability,
  registrationWarnings,
} from "@/domain/registration";
import {
  normalizeSportName,
  registrationDeadline,
  registrationDeadlineOptions,
} from "@/domain/sport";
import {
  guardRegistrationWrite,
  RegistrationConflict,
} from "@/registration/write-guard";
import { recalculateSportRankings } from "@/results/service";

export type RegistrationActionState = {
  error?: string;
  success?: string;
  warning?: string;
  needsLimitConfirmation?: boolean;
};

export async function openRegistrationEditorAction(
  formData: FormData,
): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventRegistrationEditor(eventId);
  const db = getDatabase();
  const [[sport], [event], [publication]] = await Promise.all([
    db
      .select()
      .from(sports)
      .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
      .limit(1),
    db.select().from(events).where(eq(events.id, eventId)).limit(1),
    db
      .select({ state: publications.state })
      .from(publications)
      .where(
        and(eq(publications.sportId, sportId), eq(publications.kind, "sport")),
      )
      .limit(1),
  ]);
  if (!sport || !event)
    redirect(
      `/haldus/uritused/${eventId}/registreerimine?error=${encodeURIComponent("Spordiala ei leitud.")}`,
    );
  if (!sport.openToRepresentatives)
    redirect(`/haldus/uritused/${eventId}/registreerimine`);
  if (event.status === "finished")
    redirect(
      `/haldus/uritused/${eventId}/registreerimine?error=${encodeURIComponent("Lõpetatud üritust ei saa muuta.")}`,
    );
  if (publication && publication.state !== "hidden")
    redirect(
      `/haldus/uritused/${eventId}/registreerimine?error=${encodeURIComponent("Avaldatud tulemused tuleb enne tulemuste vaatest avalikust maha võtta.")}`,
    );
  if (
    access.role === "representative" &&
    (!event.representativeRegistrationOpen ||
      !sport.openToRepresentatives ||
      sport.registrationPaused ||
      registrationDeadline(sport.startsAt, sport.registrationDeadlineMinutes) <=
        new Date())
  ) {
    redirect(
      `/haldus/uritused/${eventId}/registreerimine?error=${encodeURIComponent("Registreerimine ei ole sellel alal praegu muutmiseks avatud.")}`,
    );
  }
  redirect(`/haldus/uritused/${eventId}/registreerimine/${sportId}?edit=1`);
}

export async function closeRegistrationEditorAction(
  formData: FormData,
): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  await requireEventRegistrationEditor(eventId);
  redirect(`/haldus/uritused/${eventId}/registreerimine`);
}

export async function saveRegistrationLimitsAction(
  _previous: RegistrationActionState,
  formData: FormData,
): Promise<RegistrationActionState> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const deadlineMinutes = Number(formData.get("registrationDeadlineMinutes"));
  const access = await requireEventAdmin(eventId);
  const db = getDatabase();
  const [event] = await db
    .select({ status: events.status })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event || event.status === "finished")
    return { error: "Lõpetatud ürituse limiite ei saa muuta." };
  const [sport] = await db
    .select()
    .from(sports)
    .where(
      and(
        eq(sports.id, sportId),
        eq(sports.eventId, eventId),
        eq(sports.openToRepresentatives, true),
      ),
    )
    .limit(1);
  if (!sport) return { error: "Esindajatele avatud spordiala ei leitud." };
  if (
    !registrationDeadlineOptions.includes(
      deadlineMinutes as (typeof registrationDeadlineOptions)[number],
    )
  )
    return { error: "Vali lubatud registreerimise sulgemise aeg." };
  const schoolRows = await db
    .select({ id: institutions.id })
    .from(institutions)
    .where(eq(institutions.eventId, eventId));
  const categories =
    sport.sexMode === "mixed" ? (["mixed"] as const) : (["M", "N"] as const);
  const values: Array<{
    sportId: string;
    institutionId: string;
    category: "M" | "N" | "mixed";
    maximumEntries: number;
  }> = [];
  for (const school of schoolRows) {
    for (const category of categories) {
      const raw = String(
        formData.get(`limit_${school.id}_${category}`) ?? "",
      ).trim();
      const maximumEntries = raw === "" ? 0 : Number(raw);
      if (
        !Number.isInteger(maximumEntries) ||
        maximumEntries < 0 ||
        maximumEntries > 9999
      )
        return { error: "Limiit peab olema täisarv 0–9999." };
      values.push({
        sportId,
        institutionId: school.id,
        category,
        maximumEntries,
      });
    }
  }
  await db.transaction(async (tx) => {
    await tx
      .update(sports)
      .set({
        registrationDeadlineMinutes: deadlineMinutes,
        updatedAt: new Date(),
      })
      .where(eq(sports.id, sportId));
    for (const value of values) {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`${value.sportId}:${value.institutionId}:${value.category}`}, 0))`,
      );
      await tx
        .insert(registrationLimits)
        .values(value)
        .onConflictDoUpdate({
          target: [
            registrationLimits.sportId,
            registrationLimits.institutionId,
            registrationLimits.category,
          ],
          set: { maximumEntries: value.maximumEntries, updatedAt: new Date() },
        });
    }
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "registration_limits.updated",
      entityType: "sport",
      entityId: sportId,
      nextValue: {
        limits: values,
        registrationDeadlineMinutes: deadlineMinutes,
      },
    });
  });
  revalidatePath(`/haldus/uritused/${eventId}/registreerimine`);
  revalidatePath(`/haldus/uritused/${eventId}/registreerimine/limiidid`);
  return { success: "Registreerimislimiidid salvestatud." };
}

export async function createRegistrationAction(
  _previous: RegistrationActionState,
  formData: FormData,
): Promise<RegistrationActionState> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventRegistrationEditor(eventId);
  const db = getDatabase();
  const [[sport], [event]] = await Promise.all([
    db
      .select()
      .from(sports)
      .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
      .limit(1),
    db.select().from(events).where(eq(events.id, eventId)).limit(1),
  ]);
  if (!sport || !event || !sport.openToRepresentatives)
    return { error: "Selle ala eelregistreerimine ei ole avatud." };
  if (event.status === "finished")
    return { error: "Lõpetatud ürituse registreeringuid ei saa muuta." };

  let representedInstitutionId = String(
    formData.get("representedInstitutionId") ?? "",
  );
  if (access.role === "representative") {
    const [assignment] = await db
      .select({ institutionId: representativeAssignments.institutionId })
      .from(representativeAssignments)
      .where(
        and(
          eq(representativeAssignments.eventId, eventId),
          eq(representativeAssignments.userId, access.user.id),
        ),
      )
      .limit(1);
    if (!assignment) return { error: "Kasutajale ei ole kõrgkooli määratud." };
    representedInstitutionId = assignment.institutionId;
  }

  const participantIds = formData
    .getAll("participantId")
    .map(String)
    .filter(Boolean);
  const uniqueIds = [...new Set(participantIds)];
  if (uniqueIds.length !== participantIds.length)
    return { error: "Sama osalejat ei saa ühte võistkonda mitu korda lisada." };
  if (sport.form === "individual" && uniqueIds.length !== 1)
    return { error: "Individuaalalal vali täpselt üks osaleja." };
  if (
    sport.form === "team" &&
    (uniqueIds.length < (sport.teamMinSize ?? 2) ||
      uniqueIds.length > (sport.teamMaxSize ?? 50))
  )
    return {
      error: `Võistkonnas peab olema ${sport.teamMinSize ?? 2}–${sport.teamMaxSize} liiget.`,
    };
  const memberRows = uniqueIds.length
    ? await db
        .select()
        .from(participants)
        .where(
          and(
            eq(participants.eventId, eventId),
            inArray(participants.id, uniqueIds),
          ),
        )
    : [];
  if (
    memberRows.length !== uniqueIds.length ||
    memberRows.some(
      (member) =>
        !member.sex ||
        !member.institutionId ||
        !member.externalId ||
        !member.fullName,
    )
  )
    return {
      error:
        "Kõik valitud osalejad peavad olema veatud ja täielike alusandmetega.",
    };
  const schoolChoice = resolveTeamSchool(
    sport,
    memberRows,
    representedInstitutionId,
    access.role === "representative",
  );
  if (schoolChoice.error) return { error: schoolChoice.error };
  representedInstitutionId = schoolChoice.institutionId!;
  const womenError = teamWomenError(sport, memberRows);
  if (womenError) return { error: womenError };
  const orderedMembers = uniqueIds.map((id) =>
    memberRows.find((member) => member.id === id)!,
  );
  if (
    sport.form === "individual" &&
    access.role === "representative" &&
    orderedMembers[0].institutionId !== representedInstitutionId
  )
    return {
      error:
        "Individuaalalale saab esindaja lisada ainult oma kõrgkooli osaleja.",
    };
  const category = deriveEntryCategory(
    sport.sexMode,
    orderedMembers.map((member) => member.sex!),
  );
  if (!category)
    return {
      error:
        "Meeste ja naiste eraldi arvestusega alale ei saa lisada segasoolist võistkonda.",
    };

  const teamName =
    sport.form === "team"
      ? String(formData.get("teamName") ?? "").trim()
      : null;
  if (sport.form === "team" && !teamName)
    return { error: "Sisesta võistkonna nimi." };
  if (teamName) {
    const [sameName] = await db
      .select({ id: entries.id })
      .from(entries)
      .where(
        and(
          eq(entries.sportId, sportId),
          eq(entries.normalizedTeamName, normalizeSportName(teamName)),
        ),
      )
      .limit(1);
    if (sameName)
      return {
        error: "Sama nimega võistkond on sellel spordialal juba olemas.",
      };
  }

  const [[limitRow], [{ used }], duplicateRows] = await Promise.all([
    db
      .select({ maximum: registrationLimits.maximumEntries })
      .from(registrationLimits)
      .where(
        and(
          eq(registrationLimits.sportId, sportId),
          eq(registrationLimits.institutionId, representedInstitutionId),
          eq(registrationLimits.category, category),
        ),
      )
      .limit(1),
    db
      .select({ used: count() })
      .from(entries)
      .where(
        and(
          eq(entries.sportId, sportId),
          eq(entries.representedInstitutionId, representedInstitutionId),
          eq(entries.category, category),
          ne(entries.status, "withdrawn"),
        ),
      ),
    db
      .select({ participantId: entryMembers.participantId })
      .from(entryMembers)
      .innerJoin(entries, eq(entries.id, entryMembers.entryId))
      .where(
        and(
          eq(entries.sportId, sportId),
          inArray(entryMembers.participantId, uniqueIds),
          ne(entries.status, "withdrawn"),
        ),
      ),
  ]);
  const maximum = limitRow?.maximum ?? 0;
  const availability = registrationAvailability({
    role: access.role,
    masterOpen: event.representativeRegistrationOpen,
    sportOpen: sport.openToRepresentatives,
    paused: sport.registrationPaused,
    deadline: registrationDeadline(
      sport.startsAt,
      sport.registrationDeadlineMinutes,
    ),
    now: new Date(),
    lockedByOther: false,
    used,
    limit: maximum,
  });
  if (access.role === "representative" && !availability.editable)
    return {
      error: `Registreeringut ei saa salvestada: ${availability.reason}.`,
    };
  const overLimit = used >= maximum;
  if (
    access.role !== "representative" &&
    overLimit &&
    formData.get("confirmOverLimit") !== "on"
  )
    return {
      error: `Limiit ${maximum} on täis. Kinnita teadlik ületamine ja salvesta uuesti.`,
      needsLimitConfirmation: true,
    };
  const warnings = registrationWarnings({
    representedInstitutionId,
    participantInstitutionIds: orderedMembers.map(
      (member) => member.institutionId,
    ),
    duplicateOnSport: duplicateRows.length > 0,
    overLimit,
  });

  let duplicateWarning: string | undefined;
  let capacityConflict = false;
  let teamSizeConflict = false;
  try {
    await db.transaction(async (tx) => {
      await guardRegistrationWrite(tx, {
        eventId,
        sportId,
        userId: access.user.id,
        role: access.role,
        institutionId: representedInstitutionId,
        teamName,
      });
      const liveDuplicates = await tx
        .select({
          participantId: entryMembers.participantId,
          externalId: participants.externalId,
          fullName: participants.fullName,
          teamName: entries.teamName,
        })
        .from(entryMembers)
        .innerJoin(entries, eq(entries.id, entryMembers.entryId))
        .innerJoin(
          participants,
          eq(participants.id, entryMembers.participantId),
        )
        .where(
          and(
            eq(entries.sportId, sportId),
            inArray(entryMembers.participantId, uniqueIds),
            ne(entries.status, "withdrawn"),
          ),
        );
      duplicateWarning = liveDuplicates.length
        ? [
            ...new Set(
              liveDuplicates.map(
                (row) =>
                  `ID ${row.externalId ?? "–"} · ${row.fullName ?? "Nimi puudub"} on sellel alal juba kirjas${row.teamName ? ` võistkonnas „${row.teamName}“` : " individuaalosalejana"}.`,
              ),
            ),
          ].join(" ")
        : undefined;
      const liveDuplicateWarning = "PARTICIPANT_ALREADY_REGISTERED";
      if (liveDuplicates.length && !warnings.includes(liveDuplicateWarning))
        warnings.push(liveDuplicateWarning);
      if (!liveDuplicates.length) {
        const index = warnings.indexOf(liveDuplicateWarning);
        if (index >= 0) warnings.splice(index, 1);
      }

      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`${sportId}:${representedInstitutionId}:${category}`}, 0))`,
      );
      if (sport.form === "team") {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`team-size:${sportId}`}, 0))`,
        );
        const [liveSport] = await tx
          .select({ minimum: sports.teamMinSize, maximum: sports.teamMaxSize })
          .from(sports)
          .where(eq(sports.id, sportId))
          .limit(1);
        if (
          !liveSport ||
          orderedMembers.length < (liveSport.minimum ?? 2) ||
          orderedMembers.length > (liveSport.maximum ?? 50)
        ) {
          teamSizeConflict = true;
          return;
        }
      }
      const [[liveLimit], [{ liveUsed }]] = await Promise.all([
        tx
          .select({ maximum: registrationLimits.maximumEntries })
          .from(registrationLimits)
          .where(
            and(
              eq(registrationLimits.sportId, sportId),
              eq(registrationLimits.institutionId, representedInstitutionId),
              eq(registrationLimits.category, category),
            ),
          )
          .limit(1),
        tx
          .select({ liveUsed: count() })
          .from(entries)
          .where(
            and(
              eq(entries.sportId, sportId),
              eq(entries.representedInstitutionId, representedInstitutionId),
              eq(entries.category, category),
              ne(entries.status, "withdrawn"),
            ),
          ),
      ]);
      if (
        access.role === "representative" &&
        liveUsed >= (liveLimit?.maximum ?? 0)
      ) {
        capacityConflict = true;
        return;
      }
      const [entry] = await tx
        .insert(entries)
        .values({
          sportId,
          kind: sport.form,
          teamName,
          normalizedTeamName: teamName ? normalizeSportName(teamName) : null,
          representedInstitutionId,
          category,
          status: "registered",
          registeredByUserId: access.user.id,
          registrationWarningCodes: warnings,
        })
        .returning({ id: entries.id });
      await tx.insert(entryMembers).values(
        orderedMembers.map((member, index) => ({
          entryId: entry.id,
          participantId: member.id,
          memberOrder: index + 1,
        })),
      );
      await tx.insert(results).values({ entryId: entry.id, status: "missing" });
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
        .where(eq(sports.id, sportId));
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
            eq(publications.sportId, sportId),
            eq(publications.kind, "sport"),
          ),
        );
      await tx
        .update(exportJobs)
        .set({ invalidatedAt: new Date() })
        .where(
          and(
            eq(exportJobs.eventId, eventId),
            or(eq(exportJobs.sportId, sportId), isNull(exportJobs.sportId)),
          ),
        );
      await tx.insert(auditLogs).values({
        eventId,
        actorUserId: access.user.id,
        action: "registration.created",
        entityType: "entry",
        entityId: entry.id,
        nextValue: {
          sportId,
          representedInstitutionId,
          category,
          teamName,
          participantIds: uniqueIds,
          warnings,
        },
      });
    });
  } catch (error) {
    return {
      error:
        error instanceof RegistrationConflict
          ? error.message
          : "Registreeringu salvestamine ebaõnnestus. Värskenda vaadet ja proovi uuesti.",
    };
  }
  if (capacityConflict)
    return {
      error:
        "Registreerimislimiidi viimane koht täitus teise kasutaja salvestusega. Värskenda vaadet.",
    };
  if (teamSizeConflict)
    return {
      error:
        "Võistkonna liikmete piir muutus. Värskenda vaadet ja proovi uuesti.",
    };
  revalidatePath(`/haldus/uritused/${eventId}/registreerimine/${sportId}`);
  revalidatePath(`/haldus/uritused/${eventId}/registreerimine`);
  return { success: "Salvestatud.", warning: duplicateWarning };
}

export async function updateRegistrationAction(
  _previous: RegistrationActionState,
  formData: FormData,
): Promise<RegistrationActionState> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const entryId = String(formData.get("entryId") ?? "");
  const access = await requireEventRegistrationEditor(eventId);
  const db = getDatabase();
  const [[sport], [event], [existing]] = await Promise.all([
    db
      .select()
      .from(sports)
      .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
      .limit(1),
    db.select().from(events).where(eq(events.id, eventId)).limit(1),
    db
      .select({ entry: entries, resultStatus: results.status })
      .from(entries)
      .leftJoin(results, eq(results.entryId, entries.id))
      .where(and(eq(entries.id, entryId), eq(entries.sportId, sportId)))
      .limit(1),
  ]);
  if (!sport || !event || !existing || !sport.openToRepresentatives)
    return { error: "Registreeringut ei leitud." };
  if (event.status === "finished")
    return { error: "Lõpetatud ürituse registreeringuid ei saa muuta." };

  let representedInstitutionId = String(
    formData.get("representedInstitutionId") ?? "",
  );
  if (access.role === "representative") {
    const [assignment] = await db
      .select({ institutionId: representativeAssignments.institutionId })
      .from(representativeAssignments)
      .where(
        and(
          eq(representativeAssignments.eventId, eventId),
          eq(representativeAssignments.userId, access.user.id),
        ),
      )
      .limit(1);
    if (
      !assignment ||
      existing.entry.representedInstitutionId !== assignment.institutionId
    )
      return { error: "Saad muuta ainult oma kõrgkooli registreeringuid." };
    if (existing.resultStatus !== "missing")
      return {
        error:
          "Tulemusega registreeringut saab muuta ainult administraator või sisestaja.",
      };
    representedInstitutionId = assignment.institutionId;
  }

  const participantIds = formData
    .getAll("participantId")
    .map(String)
    .filter(Boolean);
  const uniqueIds = [...new Set(participantIds)];
  if (uniqueIds.length !== participantIds.length)
    return { error: "Sama osalejat ei saa ühte võistkonda mitu korda lisada." };
  if (sport.form === "individual" && uniqueIds.length !== 1)
    return { error: "Individuaalalal vali täpselt üks osaleja." };
  if (
    sport.form === "team" &&
    (uniqueIds.length < (sport.teamMinSize ?? 2) ||
      uniqueIds.length > (sport.teamMaxSize ?? 50))
  )
    return {
      error: `Võistkonnas peab olema ${sport.teamMinSize ?? 2}–${sport.teamMaxSize} liiget.`,
    };
  const memberRows = uniqueIds.length
    ? await db
        .select()
        .from(participants)
        .where(
          and(
            eq(participants.eventId, eventId),
            inArray(participants.id, uniqueIds),
          ),
        )
    : [];
  if (
    memberRows.length !== uniqueIds.length ||
    memberRows.some(
      (member) =>
        !member.sex ||
        !member.institutionId ||
        !member.externalId ||
        !member.fullName,
    )
  )
    return {
      error:
        "Kõik valitud osalejad peavad olema veatud ja täielike alusandmetega.",
    };
  const schoolChoice = resolveTeamSchool(
    sport,
    memberRows,
    representedInstitutionId,
    access.role === "representative",
  );
  if (schoolChoice.error) return { error: schoolChoice.error };
  representedInstitutionId = schoolChoice.institutionId!;
  const womenError = teamWomenError(sport, memberRows);
  if (womenError) return { error: womenError };
  const orderedMembers = uniqueIds.map((id) =>
    memberRows.find((member) => member.id === id)!,
  );
  if (
    sport.form === "individual" &&
    access.role === "representative" &&
    orderedMembers[0].institutionId !== representedInstitutionId
  )
    return {
      error:
        "Individuaalalale saab esindaja lisada ainult oma kõrgkooli osaleja.",
    };
  const category = deriveEntryCategory(
    sport.sexMode,
    orderedMembers.map((member) => member.sex!),
  );
  if (!category)
    return {
      error:
        "Meeste ja naiste eraldi arvestusega alale ei saa lisada segasoolist võistkonda.",
    };
  const teamName =
    sport.form === "team"
      ? String(formData.get("teamName") ?? "").trim()
      : null;
  if (sport.form === "team" && !teamName)
    return { error: "Sisesta võistkonna nimi." };
  if (teamName) {
    const [sameName] = await db
      .select({ id: entries.id })
      .from(entries)
      .where(
        and(
          eq(entries.sportId, sportId),
          eq(entries.normalizedTeamName, normalizeSportName(teamName)),
          ne(entries.id, entryId),
        ),
      )
      .limit(1);
    if (sameName)
      return {
        error: "Sama nimega võistkond on sellel spordialal juba olemas.",
      };
  }

  const [[limitRow], [{ used }], duplicateRows] = await Promise.all([
    db
      .select({ maximum: registrationLimits.maximumEntries })
      .from(registrationLimits)
      .where(
        and(
          eq(registrationLimits.sportId, sportId),
          eq(registrationLimits.institutionId, representedInstitutionId),
          eq(registrationLimits.category, category),
        ),
      )
      .limit(1),
    db
      .select({ used: count() })
      .from(entries)
      .where(
        and(
          eq(entries.sportId, sportId),
          eq(entries.representedInstitutionId, representedInstitutionId),
          eq(entries.category, category),
          ne(entries.status, "withdrawn"),
          ne(entries.id, entryId),
        ),
      ),
    db
      .select({ participantId: entryMembers.participantId })
      .from(entryMembers)
      .innerJoin(entries, eq(entries.id, entryMembers.entryId))
      .where(
        and(
          eq(entries.sportId, sportId),
          inArray(entryMembers.participantId, uniqueIds),
          ne(entries.status, "withdrawn"),
          ne(entries.id, entryId),
        ),
      ),
  ]);
  const maximum = limitRow?.maximum ?? 0;
  const availability = registrationAvailability({
    role: access.role,
    masterOpen: event.representativeRegistrationOpen,
    sportOpen: sport.openToRepresentatives,
    paused: sport.registrationPaused,
    deadline: registrationDeadline(
      sport.startsAt,
      sport.registrationDeadlineMinutes,
    ),
    now: new Date(),
    lockedByOther: false,
    used,
    limit: maximum,
  });
  if (access.role === "representative" && !availability.editable)
    return {
      error: `Registreeringut ei saa salvestada: ${availability.reason}.`,
    };
  const overLimit = used >= maximum;
  if (
    access.role !== "representative" &&
    overLimit &&
    formData.get("confirmOverLimit") !== "on"
  )
    return {
      error: `Limiit ${maximum} on täis. Kinnita teadlik ületamine ja salvesta uuesti.`,
      needsLimitConfirmation: true,
    };
  const warnings = registrationWarnings({
    representedInstitutionId,
    participantInstitutionIds: orderedMembers.map(
      (member) => member.institutionId,
    ),
    duplicateOnSport: duplicateRows.length > 0,
    overLimit,
  });

  let duplicateWarning: string | undefined;
  let capacityConflict = false;
  let teamSizeConflict = false;
  try {
    await db.transaction(async (tx) => {
      await guardRegistrationWrite(tx, {
        eventId,
        sportId,
        userId: access.user.id,
        role: access.role,
        institutionId: representedInstitutionId,
        teamName,
        entryId,
        expectedUpdatedAt: String(
          formData.get("expectedUpdatedAt") ??
            existing.entry.updatedAt.toISOString(),
        ),
      });
      const liveDuplicates = await tx
        .select({
          participantId: entryMembers.participantId,
          externalId: participants.externalId,
          fullName: participants.fullName,
          teamName: entries.teamName,
        })
        .from(entryMembers)
        .innerJoin(entries, eq(entries.id, entryMembers.entryId))
        .innerJoin(
          participants,
          eq(participants.id, entryMembers.participantId),
        )
        .where(
          and(
            eq(entries.sportId, sportId),
            inArray(entryMembers.participantId, uniqueIds),
            ne(entries.status, "withdrawn"),
            ne(entries.id, entryId),
          ),
        );
      duplicateWarning = liveDuplicates.length
        ? [
            ...new Set(
              liveDuplicates.map(
                (row) =>
                  `ID ${row.externalId ?? "–"} · ${row.fullName ?? "Nimi puudub"} on sellel alal juba kirjas${row.teamName ? ` võistkonnas „${row.teamName}“` : " individuaalosalejana"}.`,
              ),
            ),
          ].join(" ")
        : undefined;
      const liveDuplicateWarning = "PARTICIPANT_ALREADY_REGISTERED";
      if (liveDuplicates.length && !warnings.includes(liveDuplicateWarning))
        warnings.push(liveDuplicateWarning);
      if (!liveDuplicates.length) {
        const index = warnings.indexOf(liveDuplicateWarning);
        if (index >= 0) warnings.splice(index, 1);
      }

      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`${sportId}:${representedInstitutionId}:${category}`}, 0))`,
      );
      if (sport.form === "team") {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`team-size:${sportId}`}, 0))`,
        );
        const [liveSport] = await tx
          .select({ minimum: sports.teamMinSize, maximum: sports.teamMaxSize })
          .from(sports)
          .where(eq(sports.id, sportId))
          .limit(1);
        if (
          !liveSport ||
          orderedMembers.length < (liveSport.minimum ?? 2) ||
          orderedMembers.length > (liveSport.maximum ?? 50)
        ) {
          teamSizeConflict = true;
          return;
        }
      }
      const [[liveLimit], [{ liveUsed }]] = await Promise.all([
        tx
          .select({ maximum: registrationLimits.maximumEntries })
          .from(registrationLimits)
          .where(
            and(
              eq(registrationLimits.sportId, sportId),
              eq(registrationLimits.institutionId, representedInstitutionId),
              eq(registrationLimits.category, category),
            ),
          )
          .limit(1),
        tx
          .select({ liveUsed: count() })
          .from(entries)
          .where(
            and(
              eq(entries.sportId, sportId),
              eq(entries.representedInstitutionId, representedInstitutionId),
              eq(entries.category, category),
              ne(entries.status, "withdrawn"),
              ne(entries.id, entryId),
            ),
          ),
      ]);
      if (
        access.role === "representative" &&
        liveUsed >= (liveLimit?.maximum ?? 0)
      ) {
        capacityConflict = true;
        return;
      }
      await tx
        .update(entries)
        .set({
          teamName,
          normalizedTeamName: teamName ? normalizeSportName(teamName) : null,
          representedInstitutionId,
          category,
          registrationWarningCodes: warnings,
          updatedAt: new Date(),
        })
        .where(eq(entries.id, entryId));
      await tx.delete(entryMembers).where(eq(entryMembers.entryId, entryId));
      await tx.insert(entryMembers).values(
        orderedMembers.map((member, index) => ({
          entryId,
          participantId: member.id,
          memberOrder: index + 1,
        })),
      );
      await recalculateSportRankings(tx, sport);
      await tx
        .update(sports)
        .set({
          resultLifecycle:
            sport.resultLifecycle === "final"
              ? "editing"
              : sport.resultLifecycle,
          updatedAt: new Date(),
        })
        .where(eq(sports.id, sportId));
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
            eq(publications.sportId, sportId),
            eq(publications.kind, "sport"),
          ),
        );
      await tx
        .update(exportJobs)
        .set({ invalidatedAt: new Date() })
        .where(
          and(
            eq(exportJobs.eventId, eventId),
            or(eq(exportJobs.sportId, sportId), isNull(exportJobs.sportId)),
          ),
        );
      await tx.insert(auditLogs).values({
        eventId,
        actorUserId: access.user.id,
        action: "registration.updated",
        entityType: "entry",
        entityId: entryId,
        previousValue: { entry: existing.entry },
        nextValue: {
          representedInstitutionId,
          category,
          teamName,
          participantIds: uniqueIds,
          warnings,
        },
      });
    });
  } catch (error) {
    return {
      error:
        error instanceof RegistrationConflict
          ? error.message
          : "Registreeringu salvestamine ebaõnnestus. Värskenda vaadet ja proovi uuesti.",
    };
  }
  if (capacityConflict)
    return {
      error:
        "Registreerimislimiidi viimane koht täitus teise kasutaja salvestusega. Värskenda vaadet.",
    };
  if (teamSizeConflict)
    return {
      error:
        "Võistkonna liikmete piir muutus. Värskenda vaadet ja proovi uuesti.",
    };
  revalidatePath(`/haldus/uritused/${eventId}/registreerimine/${sportId}`);
  revalidatePath(`/haldus/uritused/${eventId}/registreerimine`);
  return { success: "Salvestatud.", warning: duplicateWarning };
}

export async function deleteRegistrationAction(
  formData: FormData,
): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const entryId = String(formData.get("entryId") ?? "");
  const access = await requireEventRegistrationEditor(eventId);
  const resultEditor =
    access.role !== "representative" && formData.get("resultEditor") === "true";
  const db = getDatabase();
  const [event] = await db
    .select({ status: events.status })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event || event.status === "finished") return;
  const [[row], [sport]] = await Promise.all([
    db
      .select({ entry: entries, resultStatus: results.status })
      .from(entries)
      .leftJoin(results, eq(results.entryId, entries.id))
      .where(and(eq(entries.id, entryId), eq(entries.sportId, sportId)))
      .limit(1),
    db
      .select()
      .from(sports)
      .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
      .limit(1),
  ]);
  if (
    !row ||
    !sport ||
    (access.role === "representative" && !sport.openToRepresentatives)
  )
    return;
  if (access.role === "representative") {
    const [assignment] = await db
      .select({ institutionId: representativeAssignments.institutionId })
      .from(representativeAssignments)
      .where(
        and(
          eq(representativeAssignments.eventId, eventId),
          eq(representativeAssignments.userId, access.user.id),
        ),
      )
      .limit(1);
    if (
      !assignment ||
      row.entry.representedInstitutionId !== assignment.institutionId ||
      row.resultStatus !== "missing"
    )
      return;
  }
  try {
    await db.transaction(async (tx) => {
      await guardRegistrationWrite(tx, {
        eventId,
        sportId,
        userId: access.user.id,
        role: access.role,
        institutionId: row.entry.representedInstitutionId ?? undefined,
        entryId,
        resultSessionId: resultEditor ? access.user.sessionId : undefined,
        expectedUpdatedAt: String(
          formData.get("expectedUpdatedAt") ??
            row.entry.updatedAt.toISOString(),
        ),
      });
      await tx.delete(entries).where(eq(entries.id, entryId));
      await recalculateSportRankings(tx, sport);
      await tx
        .update(sports)
        .set({ resultLifecycle: "editing", updatedAt: new Date() })
        .where(
          and(eq(sports.id, sportId), eq(sports.resultLifecycle, "final")),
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
            eq(publications.sportId, sportId),
            eq(publications.kind, "sport"),
          ),
        );
      await tx
        .update(exportJobs)
        .set({ invalidatedAt: new Date() })
        .where(
          and(
            eq(exportJobs.eventId, eventId),
            or(eq(exportJobs.sportId, sportId), isNull(exportJobs.sportId)),
          ),
        );
      await tx.insert(auditLogs).values({
        eventId,
        actorUserId: access.user.id,
        action: "registration.deleted",
        entityType: "entry",
        entityId: entryId,
        previousValue: { entry: row.entry, resultStatus: row.resultStatus },
      });
    });
  } catch (error) {
    redirect(
      `/haldus/uritused/${eventId}/${resultEditor ? "tulemused" : "registreerimine"}/${sportId}?edit=1&error=${encodeURIComponent(error instanceof RegistrationConflict ? error.message : "Kustutamine ebaõnnestus. Värskenda lehte.")}`,
    );
  }
  revalidatePath(`/haldus/uritused/${eventId}`, "layout");
  revalidatePath(`/haldus/uritused/${eventId}/registreerimine/${sportId}`);
  revalidatePath(`/haldus/uritused/${eventId}/registreerimine`);
}
