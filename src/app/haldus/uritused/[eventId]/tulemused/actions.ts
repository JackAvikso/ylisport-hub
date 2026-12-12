"use server";
import { parseCombinedStageValue } from "@/domain/combined-stages";
import { checkSportRegistration } from "@/domain/sport-registration-check";
import { resolveTeamSchool, teamWomenError } from "@/domain/team-composition";

import { parsePointSegments } from "@/domain/point-segments";
import {
  nonStopPoints,
  nonStopStatus,
  parseNonStopDistance,
} from "@/domain/non-stop";
import {
  parseNonStopWorkbook,
  type NonStopComponent,
} from "@/domain/non-stop-workbook";

import { and, count, eq, gt, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEventEditor } from "@/auth/session";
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
  resultImportErrors,
  results,
  sportLocks,
  sports,
} from "@/db/schema";
import {
  parseResultWorkbook,
  type ParsedResultRow,
} from "@/domain/result-import";
import {
  deriveEntryCategory,
  registrationWarnings,
} from "@/domain/registration";
import {
  hasCompleteResult,
  type FinalRoundResult,
  calculateElapsed,
  timePartsToCentiseconds,
} from "@/domain/results-ranking";
import { validateManualPlaces } from "@/domain/scoring";
import { normalizeSportName } from "@/domain/sport";
import {
  renewSportLock,
  acquireSportLock,
  releaseSportLock,
  SportLockError,
} from "@/registration/lock-service";
import {
  getSportResultData,
  recalculateSportRankings,
  validateSportForFinalization,
  type Transaction,
} from "@/results/service";

export type ResultActionState = {
  error?: string;
  success?: string;
  version?: number;
  needsLimitConfirmation?: boolean;
};

export async function addResultParticipantAction(
  _previous: ResultActionState,
  formData: FormData,
): Promise<ResultActionState> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventEditor(eventId);
  if (!(await hasOwnLock(sportId, access.user.id, access.user.sessionId)))
    return { error: "Sisestuslukk on aegunud. Ava ala uuesti." };
  const db = getDatabase();
  const [[sport], [event]] = await Promise.all([
    db
      .select()
      .from(sports)
      .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
      .limit(1),
    db
      .select({ status: events.status })
      .from(events)
      .where(eq(events.id, eventId))
      .limit(1),
  ]);
  if (
    !sport ||
    sport.resultLifecycle !== "editing" ||
    !event ||
    event.status === "finished"
  )
    return { error: "Sellel alal ei saa osalejaid tulemuste juures lisada." };
  const entryId = String(formData.get("entryId") ?? "");
  const [existingEntry] = entryId
    ? await db
        .select()
        .from(entries)
        .where(and(eq(entries.id, entryId), eq(entries.sportId, sportId)))
        .limit(1)
    : [];
  if (entryId && !existingEntry)
    return { error: "Kirjet ei leitud sellelt alalt." };
  const previousMembers = existingEntry
    ? await db
        .select({ participantId: entryMembers.participantId })
        .from(entryMembers)
        .where(eq(entryMembers.entryId, entryId))
    : [];
  const [publication] = await db
    .select({ id: publications.id })
    .from(publications)
    .where(
      and(eq(publications.sportId, sportId), ne(publications.state, "hidden")),
    )
    .limit(1);
  if (publication)
    return { error: "Võta tulemused enne muutmist avalikust maha." };
  const participantIds = formData
    .getAll("participantId")
    .map(String)
    .filter(Boolean);
  const uniqueIds = [...new Set(participantIds)];
  if (uniqueIds.length !== participantIds.length)
    return { error: "Sama osalejat ei saa ühte võistkonda mitu korda lisada." };
  if (
    sport.form === "individual"
      ? uniqueIds.length !== 1
      : uniqueIds.length < (sport.teamMinSize ?? 2) ||
        uniqueIds.length > (sport.teamMaxSize ?? 50)
  )
    return {
      error:
        sport.form === "individual"
          ? "Vali üks osaleja."
          : `Võistkonnas peab olema ${sport.teamMinSize ?? 2}–${sport.teamMaxSize ?? 50} liiget.`,
    };
  const memberRows = await db
    .select()
    .from(participants)
    .where(
      and(
        eq(participants.eventId, eventId),
        inArray(participants.id, uniqueIds),
      ),
    );
  if (
    memberRows.length !== uniqueIds.length ||
    memberRows.some(
      (member) =>
        member.hasImportError ||
        !member.sex ||
        !member.institutionId ||
        !member.externalId ||
        !member.fullName,
    )
  )
    return {
      error:
        "Valitud osalejad peavad olema ürituse nimekirjas ja täielike alusandmetega.",
    };
  const womenError = teamWomenError(sport, memberRows);
  if (womenError) return { error: womenError };
  const orderedMembers = uniqueIds.map((id) =>
    memberRows.find((member) => member.id === id)!,
  );
  const category = deriveEntryCategory(
    sport.sexMode,
    orderedMembers.map((member) => member.sex!),
  );
  if (!category)
    return { error: "Osalejate sooline koosseis ei sobi ala arvestusega." };
  const teamName =
    sport.form === "team"
      ? String(formData.get("teamName") ?? "").trim()
      : null;
  if (sport.form === "team" && !teamName)
    return { error: "Sisesta võistkonna nimi." };
  const schoolChoice = resolveTeamSchool(
    sport,
    orderedMembers,
    String(formData.get("representedInstitutionId") ?? ""),
  );
  if (schoolChoice.error) return { error: schoolChoice.error };
  const representedInstitutionId = schoolChoice.institutionId!;
  const [institution] = await db
    .select({ id: institutions.id })
    .from(institutions)
    .where(
      and(
        eq(institutions.id, representedInstitutionId),
        eq(institutions.eventId, eventId),
      ),
    )
    .limit(1);
  if (!institution) return { error: "Vali võistkonna kõrgkool." };
  const [sameName] = teamName
    ? await db
        .select({ id: entries.id })
        .from(entries)
        .where(
          and(
            eq(entries.sportId, sportId),
            eq(entries.normalizedTeamName, normalizeSportName(teamName)),
            ...(entryId ? [ne(entries.id, entryId)] : []),
          ),
        )
        .limit(1)
    : [];
  if (sameName) return { error: "Sama nimega võistkond on alal juba olemas." };
  const duplicates = await db
    .select({ participantId: entryMembers.participantId })
    .from(entryMembers)
    .innerJoin(entries, eq(entries.id, entryMembers.entryId))
    .where(
      and(
        eq(entries.sportId, sportId),
        inArray(entryMembers.participantId, uniqueIds),
        ne(entries.status, "withdrawn"),
        ...(entryId ? [ne(entries.id, entryId)] : []),
      ),
    );
  let overLimit = false;
  if (sport.openToRepresentatives) {
    const [[limit], [{ used }]] = await Promise.all([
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
            ...(entryId ? [ne(entries.id, entryId)] : []),
          ),
        ),
    ]);
    overLimit = used >= (limit?.maximum ?? 0);
    if (overLimit && formData.get("confirmOverLimit") !== "on")
      return {
        error: `Limiit ${limit?.maximum ?? 0} on täis. Kinnita teadlik ületamine ja salvesta uuesti.`,
        needsLimitConfirmation: true,
      };
  }
  const warnings = registrationWarnings({
    representedInstitutionId,
    participantInstitutionIds: orderedMembers.map(
      (member) => member.institutionId,
    ),
    duplicateOnSport: duplicates.length > 0,
    overLimit,
  });
  let initialResult: Omit<typeof results.$inferInsert, "entryId"> = {
    status: "missing",
  };
  if (!entryId) {
    const start = timeValue(formData, "start");
    const finish = timeValue(formData, "finish");
    const net = timeValue(formData, "net");
    const place = nullableNumber(formData.get("manualPlace"));
    const points = nullableNumber(formData.get("points"));
    if (
      [start, finish, net].some((value) => value === undefined) ||
      [place, points].some((value) => value != null && !Number.isFinite(value))
    )
      return { error: "Kontrolli sisestatud arve ja ajavälju." };
    if (place != null && (!Number.isInteger(place) || place < 1))
      return { error: "Koht peab olema positiivne täisarv." };
    if (sport.resultType === "non_stop") {
      const shot = parseNonStopDistance(String(formData.get("shotPut") ?? ""));
      const jump = parseNonStopDistance(String(formData.get("longJump") ?? ""));
      if (
        shot === undefined ||
        jump === undefined ||
        (start ?? 0) >= 8640000 ||
        (finish ?? 0) >= 8640000
      )
        return { error: "Kontrolli aegu ja kaugusi." };
      const values = {
        startCentiseconds: start ?? null,
        finishCentiseconds: finish ?? null,
        elapsedCentiseconds: net ?? null,
        shotPutCentimeters: shot,
        longJumpCentimeters: jump,
      };
      try {
        const score = nonStopPoints(values);
        const status = nonStopStatus(values);
        initialResult = {
          ...values,
          status,
          elapsedCentiseconds: score.elapsedCentiseconds,
          points: status === "valid" ? String(score.total) : null,
        };
      } catch (error) {
        return { error: (error as Error).message };
      }
    } else {
      const usesPoints =
        sport.resultType === "points" || sport.resultType === "points_and_time";
      const usesTime =
        sport.resultType === "time" || sport.resultType === "points_and_time";
      const segments =
        usesPoints && sport.pointsSegmentsCount
          ? parsePointSegments(
              Array.from({ length: sport.pointsSegmentsCount }, (_, i) =>
                String(formData.get(`pointSegment_${i}`) ?? ""),
              ),
            )
          : null;
      if (usesPoints && sport.pointsSegmentsCount && !segments)
        return { error: "Kontrolli vahetulemusi." };
      const effectivePoints = usesPoints
        ? segments
          ? segments.total
          : points == null
            ? null
            : String(points)
        : null;
      initialResult = {
        points: effectivePoints,
        pointSegments: segments?.segments ?? null,
        manualPlace: sport.resultType === "manual_place" ? place : null,
        startCentiseconds:
          usesTime && sport.timeHasSeparateStart ? start : null,
        finishCentiseconds: usesTime ? finish : null,
        elapsedCentiseconds: usesTime
          ? calculateElapsed(
              start ?? null,
              finish ?? null,
              sport.timeHasSeparateStart,
            )
          : null,
        status: "missing",
      };
      if (
        segments?.complete !== false &&
        (effectivePoints != null ||
          initialResult.manualPlace != null ||
          (usesTime && (start != null || finish != null)))
      )
        initialResult.status = "valid";
    }
  }
  await db.transaction(async (tx) => {
    const values = {
      teamName,
      normalizedTeamName: teamName ? normalizeSportName(teamName) : null,
      representedInstitutionId,
      category,
      status: "registered" as const,
      registrationWarningCodes: warnings,
    };
    const [entry] = existingEntry
      ? await tx
          .update(entries)
          .set(values)
          .where(and(eq(entries.id, entryId), eq(entries.sportId, sportId)))
          .returning({ id: entries.id })
      : await tx
          .insert(entries)
          .values({
            ...values,
            sportId,
            kind: sport.form,
            registeredByUserId: access.user.id,
          })
          .returning({ id: entries.id });
    if (existingEntry)
      await tx.delete(entryMembers).where(eq(entryMembers.entryId, entry.id));
    await tx.insert(entryMembers).values(
      orderedMembers.map((member, index) => ({
        entryId: entry.id,
        participantId: member.id,
        memberOrder: index + 1,
      })),
    );
    if (!existingEntry)
      await tx.insert(results).values({ entryId: entry.id, ...initialResult });
    await recalculateSportRankings(tx, sport);
    await tx
      .update(sports)
      .set({ settingsLocked: true, updatedAt: new Date() })
      .where(eq(sports.id, sportId));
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
      action: existingEntry
        ? "registration.updated"
        : "results.participant_added",
      entityType: "entry",
      entityId: entry.id,
      previousValue: existingEntry
        ? {
            teamName: existingEntry.teamName,
            representedInstitutionId: existingEntry.representedInstitutionId,
            participantIds: previousMembers.map((m) => m.participantId),
          }
        : null,
      nextValue: {
        sportId,
        participantIds: uniqueIds,
        representedInstitutionId,
        warnings,
        ...(existingEntry ? {} : { initialResult }),
      },
    });
  });
  revalidatePath(`/haldus/uritused/${eventId}/registreerimine/${sportId}`);
  revalidatePath(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
  return {
    success: existingEntry
      ? "Liikmed salvestatud."
      : sport.form === "team"
        ? "Võistkond lisatud."
        : "Osaleja lisatud.",
  };
}

function nullableNumber(value: FormDataEntryValue | null): number | null {
  const text = String(value ?? "")
    .trim()
    .replace(",", ".");
  if (!text) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : Number.NaN;
}

function timeValue(
  formData: FormData,
  prefix: string,
): number | null | undefined {
  const hourText = String(formData.get(`${prefix}Hour`) ?? "").trim();
  const minuteText = String(formData.get(`${prefix}Minute`) ?? "").trim();
  const secondText = String(formData.get(`${prefix}Second`) ?? "")
    .trim()
    .replace(",", ".");
  const hundredthText = String(formData.get(`${prefix}Hundredth`) ?? "").trim();
  if (!hourText && !minuteText && !secondText && !hundredthText) return null;
  const hundredth = Number(hundredthText || 0);
  if (!Number.isInteger(hundredth) || hundredth < 0 || hundredth > 99)
    return undefined;
  const value = timePartsToCentiseconds(
    Number(hourText || 0),
    Number(minuteText || 0),
    Number(secondText || 0) + hundredth / 100,
  );
  return value == null ? undefined : value;
}

async function hasOwnLock(
  sportId: string,
  userId: string,
  sessionId: string,
): Promise<boolean> {
  const [row] = await getDatabase()
    .select({ sportId: sportLocks.sportId })
    .from(sportLocks)
    .where(
      and(
        eq(sportLocks.sportId, sportId),
        eq(sportLocks.ownerUserId, userId),
        eq(sportLocks.sessionId, sessionId),
        gt(sportLocks.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function openResultEditorAction(
  formData: FormData,
): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventEditor(eventId);
  const [sport] = await getDatabase()
    .select()
    .from(sports)
    .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
    .limit(1);
  if (!sport)
    redirect(
      `/haldus/uritused/${eventId}/tulemused?error=${encodeURIComponent("Spordiala ei leitud.")}`,
    );
  if (sport.resultLifecycle === "final")
    redirect(
      `/haldus/uritused/${eventId}/tulemused?error=${encodeURIComponent("Lõplikud tulemused tuleb enne taasavada.")}`,
    );
  const [publication] = await getDatabase()
    .select({ state: publications.state })
    .from(publications)
    .where(
      and(eq(publications.sportId, sportId), eq(publications.kind, "sport")),
    )
    .limit(1);
  if (
    publication &&
    publication.state !== "hidden" &&
    !(publication.state === "preliminary" && sport.showLivePreliminary === true)
  )
    redirect(
      `/haldus/uritused/${eventId}/tulemused?error=${encodeURIComponent("Avaldatud tulemused tuleb enne avalikust maha võtta.")}`,
    );
  try {
    await acquireSportLock({
      eventId,
      sportId,
      userId: access.user.id,
      sessionId: access.user.sessionId,
    });
  } catch (error) {
    redirect(
      `/haldus/uritused/${eventId}/tulemused?error=${encodeURIComponent(error instanceof SportLockError ? error.message : "Muutmislukku ei õnnestunud võtta.")}`,
    );
  }
  const opened = await getDatabase().transaction(async (tx) => {
    await acquirePublicationTransactionLock(tx, sportId);
    const [current] = await tx
      .select()
      .from(sports)
      .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
      .for("update");
    if (!current || current.resultLifecycle === "final") return false;

    const [currentPublication] = await tx
      .select({ state: publications.state })
      .from(publications)
      .where(
        and(
          eq(publications.eventId, eventId),
          eq(publications.sportId, sportId),
          eq(publications.kind, "sport"),
        ),
      )
      .limit(1);
    if (currentPublication?.state === "final") return false;
    if (currentPublication?.state === "preliminary") {
      if (current.showLivePreliminary !== true) return false;
      // The public sport view continues to use live results while its formal
      // publication is suspended for the public standings.
      await setLockedPreliminaryPublication(
        tx,
        eventId,
        sportId,
        access.user.id,
        false,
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
        action: "results.reopened_with_live_preliminary",
        entityType: "sport",
        entityId: sportId,
      });
    }
    await tx
      .update(sports)
      .set({ resultLifecycle: "editing", updatedAt: new Date() })
      .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)));
    return true;
  });
  if (!opened) {
    await releaseSportLock({
      sportId,
      userId: access.user.id,
      sessionId: access.user.sessionId,
    });
    redirect(
      `/haldus/uritused/${eventId}/tulemused?error=${encodeURIComponent("Ala avaldamise olek muutus. Ava ala uuesti.")}`,
    );
  }
  revalidatePath(`/haldus/uritused/${eventId}`);
  revalidatePath("/tulemused");
  redirect(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
}

export async function saveResultAction(
  _previous: ResultActionState,
  formData: FormData,
): Promise<ResultActionState> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const entryId = String(formData.get("entryId") ?? "");
  const version = Number(formData.get("version"));
  const access = await requireEventEditor(eventId);
  if (!(await hasOwnLock(sportId, access.user.id, access.user.sessionId)))
    return { error: "Sisestuslukk on aegunud. Ava ala uuesti." };
  const db = getDatabase();
  const [sport] = await db
    .select()
    .from(sports)
    .where(
      and(
        eq(sports.id, sportId),
        eq(sports.eventId, eventId),
        eq(sports.resultLifecycle, "editing"),
      ),
    )
    .limit(1);
  if (!sport) return { error: "Spordiala ei ole muutmiseks avatud." };
  if (sport.resultType === "non_stop")
    return { error: "Kasuta Non-Stopi tulemuste sisestamise vormi." };
  const requestedStatus = String(formData.get("status") ?? "valid");
  if (!new Set(["missing", "valid", "dsq", "dns"]).has(requestedStatus))
    return { error: "Tundmatu tulemuse olek." };
  const points = nullableNumber(formData.get("points"));
  const segmentValues = sport.pointsSegmentsCount
    ? Array.from({ length: sport.pointsSegmentsCount }, (_, index) =>
        String(formData.get(`pointSegment_${index}`) ?? ""),
      )
    : null;
  const parsedSegments = segmentValues
    ? parsePointSegments(segmentValues)
    : null;
  if (segmentValues && !parsedSegments)
    return { error: "Vahetulemus peab olema kuni nelja komakohaga arv." };
  const effectivePoints = parsedSegments
    ? parsedSegments.total == null
      ? null
      : Number(parsedSegments.total)
    : points;
  const manualPlace = nullableNumber(formData.get("manualPlace"));
  const startCentiseconds = timeValue(formData, "start");
  const finishCentiseconds = timeValue(formData, "finish");
  if (
    [effectivePoints, manualPlace].some(
      (value) => value != null && Number.isNaN(value),
    ) ||
    startCentiseconds === undefined ||
    finishCentiseconds === undefined
  )
    return { error: "Kontrolli sisestatud arve ja ajavälju." };
  if (
    manualPlace != null &&
    (!Number.isInteger(manualPlace) || manualPlace < 1)
  )
    return { error: "Koht peab olema positiivne täisarv." };
  const terminal = requestedStatus === "dsq" || requestedStatus === "dns";
  const explicitlyMissing = requestedStatus === "missing";
  const clearValues = terminal || explicitlyMissing;
  const elapsed = clearValues
    ? null
    : calculateElapsed(
        startCentiseconds ?? null,
        finishCentiseconds ?? null,
        sport.timeHasSeparateStart,
      );
  const canMarkRector =
    sport.resultType === "combined_stages" &&
    sport.form === "individual" &&
    sport.allowRectorDoublePoints;
  const isRector = formData.get("isRector") === "on";
  const combinedValues =
    sport.combinedStages?.map((stage, index) =>
      clearValues
        ? null
        : parseCombinedStageValue(
            String(formData.get("combinedStage" + index) ?? ""),
            stage.kind,
          ),
    ) ?? null;
  if (combinedValues?.includes(undefined))
    return {
      error:
        "Kontrolli vahetulemusi. Aja saab sisestada sekundites või kujul minutid:sekundid,sajandikud.",
    };
  const hasAnyValue =
    combinedValues?.some((value) => value != null) ||
    effectivePoints != null ||
    manualPlace != null ||
    startCentiseconds != null ||
    finishCentiseconds != null;
  const status = (
    terminal || explicitlyMissing
      ? requestedStatus
      : parsedSegments && !parsedSegments.complete
        ? "missing"
        : hasAnyValue
          ? "valid"
          : "missing"
  ) as "missing" | "valid" | "dsq" | "dns";
  let conflict = false;
  await db.transaction(async (tx) => {
    if (sport.resultType === "combined_stages") {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${"sport:" + sportId}, 0))`,
      );
    }
    const updated = await tx
      .update(results)
      .set({
        status,
        points:
          clearValues || effectivePoints == null
            ? null
            : String(effectivePoints),
        pointSegments: clearValues ? null : (parsedSegments?.segments ?? null),
        ...(canMarkRector ? { isRector } : {}),
        combinedValues: combinedValues?.map((value) => value ?? null) ?? null,
        manualPlace: clearValues || manualPlace == null ? null : manualPlace,
        startCentiseconds: clearValues ? null : startCentiseconds,
        finishCentiseconds: clearValues ? null : finishCentiseconds,
        elapsedCentiseconds: elapsed,
        version: sql`${results.version} + 1`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(results.entryId, entryId),
          eq(results.version, version),
          inArray(
            results.entryId,
            tx
              .select({ id: entries.id })
              .from(entries)
              .where(eq(entries.sportId, sportId)),
          ),
        ),
      )
      .returning({ id: results.id });
    if (updated.length === 0) {
      conflict = true;
      return;
    }
    await recalculateSportRankings(tx, sport);
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "result.updated",
      entityType: "entry",
      entityId: entryId,
      nextValue: {
        status,
        points: effectivePoints,
        pointSegments: parsedSegments?.segments ?? null,
        combinedValues,
        ...(canMarkRector ? { isRector } : {}),
        manualPlace,
        startCentiseconds,
        finishCentiseconds,
        elapsed,
      },
    });
  });
  if (conflict)
    return {
      error:
        "Seda tulemust muudeti teises aknas. Värskenda lehte ja proovi uuesti.",
    };
  revalidatePath(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
  return { success: "Tulemus salvestatud.", version: version + 1 };
}

export async function saveFinalRoundAction(
  _previous: ResultActionState,
  formData: FormData,
): Promise<ResultActionState> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const entryId = String(formData.get("entryId") ?? "");
  const version = Number(formData.get("version"));
  const access = await requireEventEditor(eventId);
  if (!(await hasOwnLock(sportId, access.user.id, access.user.sessionId)))
    return { error: "Sisestuslukk on aegunud. Ava ala uuesti." };
  const db = getDatabase();
  const [sport] = await db
    .select()
    .from(sports)
    .where(
      and(
        eq(sports.id, sportId),
        eq(sports.eventId, eventId),
        eq(sports.resultLifecycle, "editing"),
      ),
    )
    .limit(1);
  if (!sport?.hasFinalRound)
    return { error: "Spordiala finaal ei ole muutmiseks avatud." };
  const [source] = await db
    .select({ result: results, entry: entries })
    .from(entries)
    .innerJoin(results, eq(results.entryId, entries.id))
    .where(and(eq(entries.id, entryId), eq(entries.sportId, sportId)))
    .limit(1);
  if (!source) return { error: "Osalust ei leitud." };
  const finalQualified = formData.get("finalQualified") === "on";
  const status = String(formData.get("finalStatus") ?? "waiting");
  if (!["waiting", "valid", "dns"].includes(status))
    return { error: "Tundmatu finaali olek." };
  if (
    finalQualified &&
    !hasCompleteResult(
      {
        institutionId: source.entry.representedInstitutionId,
        ...source.result,
        points:
          source.result.points == null ? null : Number(source.result.points),
      },
      sport,
    )
  )
    return {
      error: "Enne finaali märkimist salvesta täielik eelvooru tulemus.",
    };
  let finalResult: FinalRoundResult | null = null;
  if (finalQualified && status === "dns")
    finalResult = {
      status: "dns",
      points: null,
      manualPlace: null,
      elapsedCentiseconds: null,
    };
  if (finalQualified && status === "valid") {
    const points = nullableNumber(formData.get("finalPoints"));
    const manualPlace = nullableNumber(formData.get("finalPlace"));
    const elapsedCentiseconds = timeValue(formData, "final");
    if (
      (points != null &&
        (!Number.isFinite(points) || Math.abs(points) >= 1e14)) ||
      (manualPlace != null &&
        (!Number.isInteger(manualPlace) || manualPlace < 1)) ||
      elapsedCentiseconds === undefined ||
      (elapsedCentiseconds != null && elapsedCentiseconds > 2147483647)
    )
      return { error: "Kontrolli finaalitulemuse arve ja aega." };
    finalResult = { status: "valid", points, manualPlace, elapsedCentiseconds };
  }
  let conflict = false;
  await db.transaction(async (tx) => {
    const updated = await tx
      .update(results)
      .set({
        finalQualified,
        finalResult,
        version: sql`${results.version} + 1`,
        updatedAt: new Date(),
      })
      .where(and(eq(results.entryId, entryId), eq(results.version, version)))
      .returning({ id: results.id });
    if (!updated.length) {
      conflict = true;
      return;
    }
    await recalculateSportRankings(tx, sport);
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "result.final_round_updated",
      entityType: "entry",
      entityId: entryId,
      previousValue: {
        finalQualified: source.result.finalQualified,
        finalResult: source.result.finalResult,
      },
      nextValue: { finalQualified, finalResult },
    });
  });
  if (conflict)
    return {
      error: "Tulemust muudeti teises aknas. Värskenda lehte ja proovi uuesti.",
    };
  revalidatePath(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
  const [event] = await db
    .select({ slug: events.publicSlug })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (event) revalidatePath(`/v/${event.slug}`, "layout");
  return { success: "Finaali andmed salvestatud.", version: version + 1 };
}

export async function saveNonStopResultAction(
  _previous: ResultActionState,
  formData: FormData,
): Promise<ResultActionState> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const entryId = String(formData.get("entryId") ?? "");
  const version = Number(formData.get("version"));
  const access = await requireEventEditor(eventId);
  if (!(await hasOwnLock(sportId, access.user.id, access.user.sessionId)))
    return { error: "Sisestuslukk on aegunud. Ava ala uuesti." };
  const db = getDatabase();
  const [sport] = await db
    .select()
    .from(sports)
    .where(
      and(
        eq(sports.id, sportId),
        eq(sports.eventId, eventId),
        eq(sports.resultLifecycle, "editing"),
        eq(sports.resultType, "non_stop"),
      ),
    )
    .limit(1);
  if (!sport) return { error: "Non-Stopi ala ei ole muutmiseks avatud." };
  const requestedStatus = String(formData.get("status") ?? "valid");
  if (!["valid", "missing", "dsq", "dns"].includes(requestedStatus))
    return { error: "Tundmatu tulemuse olek." };
  const clear = requestedStatus !== "valid";
  const values = {
    startCentiseconds: clear ? null : timeValue(formData, "start"),
    finishCentiseconds: clear ? null : timeValue(formData, "finish"),
    elapsedCentiseconds: clear ? null : timeValue(formData, "net"),
    shotPutCentimeters: clear
      ? null
      : parseNonStopDistance(String(formData.get("shotPut") ?? "")),
    longJumpCentimeters: clear
      ? null
      : parseNonStopDistance(String(formData.get("longJump") ?? "")),
  };
  if (Object.values(values).some((value) => value === undefined))
    return {
      error:
        "Kontrolli aegu ja kaugusi. Kaugus sisesta meetrites kahe komakohaga.",
    };
  if (
    (values.startCentiseconds ?? 0) >= 8_640_000 ||
    (values.finishCentiseconds ?? 0) >= 8_640_000
  )
    return { error: "Stardi- ja lõpuaeg peavad olema sama päeva kellaajad." };
  let score: ReturnType<typeof nonStopPoints>;
  try {
    score = nonStopPoints(values as Parameters<typeof nonStopPoints>[0]);
  } catch (error) {
    return { error: (error as Error).message };
  }
  const status = clear
    ? requestedStatus
    : nonStopStatus(values as Parameters<typeof nonStopStatus>[0]);
  let conflict = false;
  await db.transaction(async (tx) => {
    const updated = await tx
      .update(results)
      .set({
        status: status as "valid" | "missing" | "dsq" | "dns",
        points: status === "valid" ? String(score.total) : null,
        startCentiseconds: values.startCentiseconds,
        finishCentiseconds: values.finishCentiseconds,
        elapsedCentiseconds:
          status === "valid" ? score.elapsedCentiseconds : null,
        shotPutCentimeters: values.shotPutCentimeters,
        longJumpCentimeters: values.longJumpCentimeters,
        version: sql`${results.version} + 1`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(results.entryId, entryId),
          eq(results.version, version),
          inArray(
            results.entryId,
            tx
              .select({ id: entries.id })
              .from(entries)
              .where(eq(entries.sportId, sportId)),
          ),
        ),
      )
      .returning({ id: results.id });
    if (!updated.length) {
      conflict = true;
      return;
    }
    await recalculateSportRankings(tx, sport);
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "result.updated",
      entityType: "entry",
      entityId: entryId,
      nextValue: { status, ...values, ...score },
    });
  });
  if (conflict)
    return { error: "Seda tulemust muudeti teises aknas. Värskenda lehte." };
  revalidatePath(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
  return { success: "Non-Stopi tulemus salvestatud.", version: version + 1 };
}

export async function clearSportResultsAction(
  _previous: ResultActionState,
  formData: FormData,
): Promise<ResultActionState> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const mode = String(formData.get("deleteMode") ?? "");
  if (mode !== "all" && mode !== "results")
    return { error: "Vali, kas kustutada ainult tulemused või ka ID-d." };
  const access = await requireEventEditor(eventId);
  if (!(await hasOwnLock(sportId, access.user.id, access.user.sessionId)))
    return { error: "Sisestuslukk on aegunud. Ava ala uuesti." };

  const db = getDatabase();
  const result = await db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${`publication:sport:${sportId}`}))`,
    );
    const [[sport], [publication]] = await Promise.all([
      tx
        .select({ id: sports.id, lifecycle: sports.resultLifecycle })
        .from(sports)
        .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
        .limit(1),
      tx
        .select({ state: publications.state })
        .from(publications)
        .where(
          and(
            eq(publications.sportId, sportId),
            eq(publications.kind, "sport"),
          ),
        )
        .limit(1),
    ]);
    if (
      !sport ||
      sport.lifecycle !== "editing" ||
      (publication && publication.state !== "hidden")
    )
      return {
        error:
          "Avaldatud või suletud tulemusi ei saa kustutada. Ava esmalt sisestamine.",
      };

    if (mode === "all") {
      await tx.delete(entries).where(eq(entries.sportId, sportId));
    } else {
      await tx
        .update(results)
        .set({
          status: "missing",
          finalQualified: false,
          finalResult: null,
          pointSegments: null,
          points: null,
          manualPlace: null,
          startCentiseconds: null,
          finishCentiseconds: null,
          elapsedCentiseconds: null,
          shotPutCentimeters: null,
          longJumpCentimeters: null,
          combinedValues: null,
          rankFrom: null,
          rankTo: null,
          performancePoints: null,
          version: sql`${results.version} + 1`,
          updatedAt: new Date(),
        })
        .where(
          inArray(
            results.entryId,
            tx
              .select({ id: entries.id })
              .from(entries)
              .where(eq(entries.sportId, sportId)),
          ),
        );
    }
    await tx
      .delete(resultImportErrors)
      .where(eq(resultImportErrors.sportId, sportId));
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
      .update(sports)
      .set({ updatedAt: new Date() })
      .where(eq(sports.id, sportId));
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: mode === "all" ? "results.entries_cleared" : "results.cleared",
      nextValue: { deleteMode: mode },
      entityType: "sport",
      entityId: sportId,
    });
    return {
      success:
        mode === "all"
          ? "Selle spordiala tulemused, ID-d ja võistkonnad kustutatud."
          : "Tulemused kustutatud. ID-d ja võistkonnad on alles.",
    };
  });
  if (result.success) {
    revalidatePath(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
    revalidatePath(`/haldus/uritused/${eventId}`, "layout");
  }
  return result;
}

async function importParsedRows(input: {
  eventId: string;
  sport: typeof sports.$inferSelect;
  actorUserId: string;
  rows: ParsedResultRow[];
}): Promise<{ imported: number; errors: number }> {
  const db = getDatabase();
  const allExternalIds = [
    ...new Set(
      input.rows.flatMap((row) =>
        row.externalId ? [row.externalId] : row.memberExternalIds,
      ),
    ),
  ];
  const participantRows = allExternalIds.length
    ? await db
        .select()
        .from(participants)
        .where(
          and(
            eq(participants.eventId, input.eventId),
            inArray(participants.externalId, allExternalIds),
          ),
        )
    : [];
  const existingMembers = await db
    .select({
      entryId: entries.id,
      participantId: entryMembers.participantId,
      teamName: entries.normalizedTeamName,
      representedInstitutionId: entries.representedInstitutionId,
    })
    .from(entryMembers)
    .innerJoin(entries, eq(entries.id, entryMembers.entryId))
    .where(
      and(eq(entries.sportId, input.sport.id), ne(entries.status, "withdrawn")),
    );
  const existingParticipantIds = new Set(
    existingMembers.map((row) => row.participantId),
  );
  const existingEntryMembers = new Map<string, string[]>();
  for (const member of existingMembers)
    existingEntryMembers.set(member.entryId, [
      ...(existingEntryMembers.get(member.entryId) ?? []),
      member.participantId,
    ]);
  const existingTeams = new Set(
    (
      await db
        .select({ name: entries.normalizedTeamName })
        .from(entries)
        .where(eq(entries.sportId, input.sport.id))
    )
      .map((row) => row.name)
      .filter(Boolean),
  );
  let imported = 0;
  let errorCount = 0;
  await db.transaction(async (tx) => {
    for (const parsed of input.rows) {
      const errors = [...parsed.errors];
      const externalIds =
        input.sport.form === "individual"
          ? parsed.externalId
            ? [parsed.externalId]
            : []
          : parsed.memberExternalIds;
      const memberRows = externalIds
        .map((externalId) =>
          participantRows.find(
            (participant) => participant.externalId === externalId,
          ),
        )
        .filter(Boolean) as Array<typeof participants.$inferSelect>;
      if (memberRows.length !== externalIds.length)
        errors.push("Vähemalt üks ID puudub osalejate nimekirjast.");
      if (
        memberRows.some(
          (participant) =>
            participant.hasImportError ||
            !participant.sex ||
            !participant.institutionId,
        )
      )
        errors.push("Vähemalt ühe osaleja alusandmed on vigased.");
      const womenError = teamWomenError(input.sport, memberRows);
      if (womenError) errors.push(womenError);
      const normalizedTeamName = parsed.teamName
        ? normalizeSportName(parsed.teamName)
        : null;
      const matchingEntries = [
        ...new Set(
          existingMembers
            .filter((member) =>
              input.sport.form === "individual"
                ? member.participantId === memberRows[0]?.id
                : member.teamName === normalizedTeamName,
            )
            .map((member) => member.entryId),
        ),
      ];
      const matchingEntryId =
        matchingEntries.length === 1 ? matchingEntries[0] : null;
      if (matchingEntries.length > 1)
        errors.push("Selle ID või nimega on alal mitu registreeringut.");
      if (matchingEntryId && input.sport.form === "team") {
        const registeredMembers =
          existingEntryMembers.get(matchingEntryId) ?? [];
        if (
          registeredMembers.length !== memberRows.length ||
          registeredMembers.some(
            (id) => !memberRows.some((member) => member.id === id),
          )
        )
          errors.push(
            "Võistkonna liikmed ei vasta olemasolevale registreeringule.",
          );
      }
      if (
        !matchingEntryId &&
        normalizedTeamName &&
        existingTeams.has(normalizedTeamName)
      )
        errors.push("Sama nimega võistkond on alal juba olemas.");
      const category =
        memberRows.length === externalIds.length &&
        memberRows.every((participant) => participant.sex)
          ? deriveEntryCategory(
              input.sport.sexMode,
              memberRows.map((participant) => participant.sex!),
            )
          : null;
      if (!category)
        errors.push("Võistkonna sooline koosseis ei sobi ala arvestusega.");
      const existingSchool = matchingEntryId
        ? existingMembers.find((member) => member.entryId === matchingEntryId)
            ?.representedInstitutionId
        : null;
      const schoolChoice = existingSchool
        ? { institutionId: existingSchool, error: undefined }
        : resolveTeamSchool(input.sport, memberRows, "");
      if (schoolChoice.error)
        errors.push(
          schoolChoice.error +
            " Loo segatiim esmalt käsitsi või eelregistreerimisel.",
        );
      if (errors.length > 0) {
        await tx.insert(resultImportErrors).values({
          sportId: input.sport.id,
          sourceRow: parsed.sourceRow,
          rawData: parsed.rawData,
          errors,
        });
        errorCount += 1;
        continue;
      }
      const representedInstitutionId = schoolChoice.institutionId!;
      const duplicateOnSport = memberRows.some((participant) =>
        existingParticipantIds.has(participant.id),
      );
      const warnings = registrationWarnings({
        representedInstitutionId,
        participantInstitutionIds: memberRows.map(
          (participant) => participant.institutionId,
        ),
        duplicateOnSport,
        overLimit: false,
      });
      const elapsed = calculateElapsed(
        parsed.startCentiseconds,
        parsed.finishCentiseconds,
        input.sport.timeHasSeparateStart,
      );
      const terminal = parsed.status === "dsq" || parsed.status === "dns";
      const resultValues = {
        status: parsed.status,
        points:
          terminal || parsed.points == null ? null : String(parsed.points),
        pointSegments: terminal ? null : parsed.pointSegments,
        combinedValues:
          terminal || parsed.status === "missing"
            ? null
            : (parsed.combinedValues ?? null),
        manualPlace: terminal ? null : parsed.manualPlace,
        startCentiseconds: terminal ? null : parsed.startCentiseconds,
        finishCentiseconds: terminal ? null : parsed.finishCentiseconds,
        elapsedCentiseconds: terminal ? null : elapsed,
      };
      if (matchingEntryId) {
        await tx
          .update(results)
          .set({
            ...resultValues,
            version: sql`${results.version} + 1`,
            updatedAt: new Date(),
          })
          .where(eq(results.entryId, matchingEntryId));
        imported += 1;
        continue;
      }
      const [entry] = await tx
        .insert(entries)
        .values({
          sportId: input.sport.id,
          kind: input.sport.form,
          teamName: parsed.teamName,
          normalizedTeamName,
          representedInstitutionId,
          category: category!,
          status: "registered",
          registeredByUserId: input.actorUserId,
          registrationWarningCodes: warnings,
        })
        .returning({ id: entries.id });
      await tx.insert(entryMembers).values(
        memberRows.map((participant, index) => ({
          entryId: entry.id,
          participantId: participant.id,
          memberOrder: index + 1,
        })),
      );
      await tx.insert(results).values({
        entryId: entry.id,
        ...resultValues,
      });
      memberRows.forEach((participant) =>
        existingParticipantIds.add(participant.id),
      );
      if (normalizedTeamName) existingTeams.add(normalizedTeamName);
      imported += 1;
    }
    await tx
      .update(sports)
      .set({
        settingsLocked: true,
        resultLifecycle: "editing",
        updatedAt: new Date(),
      })
      .where(eq(sports.id, input.sport.id));
    await recalculateSportRankings(tx, input.sport);
    await tx.insert(auditLogs).values({
      eventId: input.eventId,
      actorUserId: input.actorUserId,
      action: "results.imported",
      entityType: "sport",
      entityId: input.sport.id,
      metadata: { imported, errors: errorCount },
    });
  });
  return { imported, errors: errorCount };
}

export async function importResultsAction(
  _previous: ResultActionState,
  formData: FormData,
): Promise<ResultActionState> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const file = formData.get("file");
  const access = await requireEventEditor(eventId);
  if (!(await hasOwnLock(sportId, access.user.id, access.user.sessionId)))
    return { error: "Sisestuslukk on aegunud. Ava ala uuesti." };
  if (!(file instanceof File) || file.size === 0)
    return { error: "Vali Exceli fail." };
  if (file.size > 10 * 1024 * 1024)
    return { error: "Fail võib olla kuni 10 MB." };
  const [sport] = await getDatabase()
    .select()
    .from(sports)
    .where(
      and(
        eq(sports.id, sportId),
        eq(sports.eventId, eventId),
        eq(sports.resultLifecycle, "editing"),
      ),
    )
    .limit(1);
  if (!sport) return { error: "Spordiala ei ole muutmiseks avatud." };
  if (sport.resultType === "non_stop")
    return { error: "Kasuta Non-Stopi kolme eraldi impordivormi." };
  try {
    const parsed = await parseResultWorkbook(await file.arrayBuffer(), sport);
    if (parsed.headerErrors.length > 0)
      return { error: parsed.headerErrors.join(" ") };
    const summary = await importParsedRows({
      eventId,
      sport,
      actorUserId: access.user.id,
      rows: parsed.rows,
    });
    revalidatePath(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
    return {
      success: `Imporditud ${summary.imported} rida. Parandamist vajab ${summary.errors} rida.`,
    };
  } catch {
    return { error: "Exceli faili ei õnnestunud lugeda." };
  }
}

export async function importNonStopAction(
  _previous: ResultActionState,
  formData: FormData,
): Promise<ResultActionState> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const component = String(formData.get("component") ?? "") as NonStopComponent;
  const file = formData.get("file");
  const access = await requireEventEditor(eventId);
  if (!(await hasOwnLock(sportId, access.user.id, access.user.sessionId)))
    return { error: "Sisestuslukk on aegunud. Ava ala uuesti." };
  if (!["run", "shot", "jump"].includes(component))
    return { error: "Tundmatu alaosa." };
  if (!(file instanceof File) || !file.size || file.size > 10 * 1024 * 1024)
    return { error: "Vali kuni 10 MB suurune Exceli fail." };
  const data = await getSportResultData(eventId, sportId);
  if (
    !data ||
    data.sport.resultType !== "non_stop" ||
    data.sport.resultLifecycle !== "editing"
  )
    return { error: "Non-Stopi ala ei ole muutmiseks avatud." };
  let parsed: Awaited<ReturnType<typeof parseNonStopWorkbook>>;
  try {
    parsed = await parseNonStopWorkbook(await file.arrayBuffer(), component);
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Exceli faili ei õnnestunud lugeda.",
    };
  }
  if (!parsed.length) return { error: "Failis pole tulemuste ridu." };
  const db = getDatabase();
  const participantRows = await db
    .select()
    .from(participants)
    .where(
      and(
        eq(participants.eventId, eventId),
        inArray(
          participants.externalId,
          parsed.map((row) => row.id),
        ),
      ),
    );
  const participantsById = new Map<
    string,
    Array<typeof participants.$inferSelect>
  >();
  for (const participant of participantRows)
    if (participant.externalId)
      participantsById.set(participant.externalId, [
        ...(participantsById.get(participant.externalId) ?? []),
        participant,
      ]);
  const activeEntries = new Set(
    data.rows
      .filter((row) => row.entry.status !== "withdrawn")
      .map((row) => row.entry.id),
  );
  const entriesById = new Map<string, string[]>();
  for (const member of data.members)
    if (member.externalId && activeEntries.has(member.entryId))
      entriesById.set(member.externalId, [
        ...(entriesById.get(member.externalId) ?? []),
        member.entryId,
      ]);
  const current = new Map(data.rows.map((row) => [row.entry.id, row.result]));
  const checked = parsed.map((row) => {
    const matches = entriesById.get(row.id) ?? [];
    const people = participantsById.get(row.id) ?? [];
    const participant = people[0];
    const reason =
      row.error ??
      (matches.length > 1
        ? `ID ${row.id} esineb sellel alal mitu korda.`
        : null) ??
      (people.length === 0
        ? `ID ${row.id} puudub ürituse osalejate nimekirjast.`
        : null) ??
      (people.length > 1
        ? `ID ${row.id} esineb ürituse osalejate nimekirjas mitu korda.`
        : null) ??
      (participant.hasImportError ||
      !participant.fullName ||
      !participant.sex ||
      !participant.institutionId
        ? `ID ${row.id} osaleja alusandmed on puudulikud.`
        : null);
    return { row, reason };
  });
  const validRows = checked
    .filter((item) => !item.reason)
    .map((item) => item.row);
  const invalidRows = checked.filter((item) => item.reason);
  let created = 0;
  await db.transaction(async (tx) => {
    const repeatedIds = new Set(parsed.map((row) => row.id));
    const previousErrors = await tx
      .select({
        id: resultImportErrors.id,
        rawData: resultImportErrors.rawData,
      })
      .from(resultImportErrors)
      .where(
        and(
          eq(resultImportErrors.sportId, sportId),
          isNull(resultImportErrors.resolvedAt),
        ),
      );
    const superseded = previousErrors
      .filter(
        (item) =>
          item.rawData.component === component &&
          repeatedIds.has(String(item.rawData.id ?? "")),
      )
      .map((item) => item.id);
    if (superseded.length)
      await tx
        .update(resultImportErrors)
        .set({ resolvedAt: new Date() })
        .where(inArray(resultImportErrors.id, superseded));
    for (const { row, reason } of invalidRows)
      await tx.insert(resultImportErrors).values({
        sportId,
        sourceRow: row.row,
        rawData: {
          component,
          id: row.id,
          startCentiseconds: row.startCentiseconds ?? null,
          finishCentiseconds: row.finishCentiseconds ?? null,
          netCentiseconds: row.netCentiseconds ?? null,
          centimeters: row.centimeters ?? null,
        },
        errors: [reason!],
      });
    for (const row of validRows) {
      let entryId = entriesById.get(row.id)?.[0];
      const prior = entryId ? current.get(entryId) : null;
      const values = {
        startCentiseconds:
          component === "run"
            ? (row.startCentiseconds ?? null)
            : (prior?.startCentiseconds ?? null),
        finishCentiseconds:
          component === "run"
            ? (row.finishCentiseconds ?? null)
            : (prior?.finishCentiseconds ?? null),
        elapsedCentiseconds:
          component === "run"
            ? (row.netCentiseconds ?? null)
            : (prior?.elapsedCentiseconds ?? null),
        shotPutCentimeters:
          component === "shot"
            ? (row.centimeters ?? null)
            : (prior?.shotPutCentimeters ?? null),
        longJumpCentimeters:
          component === "jump"
            ? (row.centimeters ?? null)
            : (prior?.longJumpCentimeters ?? null),
      };
      const score = nonStopPoints(values);
      const status = nonStopStatus(values);
      const resultValues = {
        ...values,
        elapsedCentiseconds: score.elapsedCentiseconds,
        points: status === "valid" ? String(score.total) : null,
        status,
      };
      if (!entryId) {
        const participant = participantsById.get(row.id)![0];
        const category = deriveEntryCategory(data.sport.sexMode, [
          participant.sex!,
        ]);
        if (!category) throw new Error(`ID ${row.id} sooarvestus on vigane.`);
        const [entry] = await tx
          .insert(entries)
          .values({
            sportId,
            kind: "individual",
            representedInstitutionId: participant.institutionId,
            category,
            status: "registered",
            registeredByUserId: access.user.id,
            registrationWarningCodes: [],
          })
          .returning({ id: entries.id });
        entryId = entry.id;
        await tx
          .insert(entryMembers)
          .values({ entryId, participantId: participant.id, memberOrder: 1 });
        await tx.insert(results).values({ entryId, ...resultValues });
        created += 1;
      } else {
        await tx
          .update(results)
          .set({
            ...resultValues,
            version: sql`${results.version} + 1`,
            updatedAt: new Date(),
          })
          .where(eq(results.entryId, entryId));
      }
    }
    if (validRows.length) {
      await tx
        .update(sports)
        .set({ settingsLocked: true, updatedAt: new Date() })
        .where(eq(sports.id, sportId));
      await recalculateSportRankings(tx, data.sport);
    }
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "results.imported",
      entityType: "sport",
      entityId: sportId,
      metadata: {
        component,
        imported: validRows.length,
        errors: invalidRows.length,
        created,
      },
    });
  });
  revalidatePath(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
  return {
    success: validRows.length
      ? `Imporditud ${validRows.length} ${component === "run" ? "jooksu" : component === "shot" ? "kuulitõuke" : "kaugushüppe"} tulemust. Lisatud ${created} uut osalejat sellele alale.`
      : undefined,
    error: invalidRows.length
      ? `${invalidRows.length} rida jäi importimata. Vaata allpool vigade loendit. ID peab olema selle ürituse osalejate nimekirjas.`
      : undefined,
  };
}

export async function pasteEntriesAction(
  _previous: ResultActionState,
  formData: FormData,
): Promise<ResultActionState> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const pasted = String(formData.get("pasted") ?? "").trim();
  const access = await requireEventEditor(eventId);
  if (!(await hasOwnLock(sportId, access.user.id, access.user.sessionId)))
    return { error: "Sisestuslukk on aegunud. Ava ala uuesti." };
  const [sport] = await getDatabase()
    .select()
    .from(sports)
    .where(
      and(
        eq(sports.id, sportId),
        eq(sports.eventId, eventId),
        eq(sports.resultLifecycle, "editing"),
      ),
    )
    .limit(1);
  if (!sport) return { error: "Spordiala ei ole muutmiseks avatud." };
  const lines = pasted
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return { error: "Kleebi vähemalt üks rida." };
  if (lines.length > 2000)
    return { error: "Korraga saab kleepida kuni 2000 rida." };
  const parsedRows: ParsedResultRow[] = lines.map((line, index) => {
    const cells = line.split("\t").map((cell) => cell.trim());
    const team = sport.form === "team";
    return {
      sourceRow: index + 1,
      externalId: team ? null : cells[0] || null,
      teamName: team ? cells[0] || null : null,
      memberExternalIds: team ? cells.slice(1).filter(Boolean) : [],
      status: "missing",
      points: null,
      pointSegments: null,
      manualPlace: null,
      startCentiseconds: null,
      finishCentiseconds: null,
      errors:
        team && cells.slice(1).filter(Boolean).length < (sport.teamMinSize ?? 2)
          ? [
              `Võistkonnas peab olema vähemalt ${sport.teamMinSize ?? 2} liiget.`,
            ]
          : team &&
              cells.slice(1).filter(Boolean).length > (sport.teamMaxSize ?? 50)
            ? [`Liikmeid on üle lubatud maksimumi ${sport.teamMaxSize}.`]
            : [],
      rawData: { pasted: line },
    };
  });
  const summary = await importParsedRows({
    eventId,
    sport,
    actorUserId: access.user.id,
    rows: parsedRows,
  });
  revalidatePath(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
  return {
    success: `Lisatud ${summary.imported} rida. Parandamist vajab ${summary.errors} rida.`,
  };
}

export async function resolveImportErrorAction(
  formData: FormData,
): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const errorId = String(formData.get("errorId") ?? "");
  const access = await requireEventEditor(eventId);
  if (!(await hasOwnLock(sportId, access.user.id, access.user.sessionId)))
    return;
  await getDatabase()
    .update(resultImportErrors)
    .set({ resolvedAt: new Date() })
    .where(
      and(
        eq(resultImportErrors.id, errorId),
        eq(resultImportErrors.sportId, sportId),
      ),
    );
  revalidatePath(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
}

async function acquirePublicationTransactionLock(
  tx: Transaction,
  sportId: string,
) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtext(${`publication:sport:${sportId}`}))`,
  );
}

async function setLockedPreliminaryPublication(
  tx: Transaction,
  eventId: string,
  sportId: string,
  userId: string,
  visible: boolean,
) {
  const match = and(
    eq(publications.eventId, eventId),
    eq(publications.sportId, sportId),
    eq(publications.kind, "sport"),
  );
  const [existing] = await tx.select().from(publications).where(match).limit(1);
  if (existing?.state === "final") return;

  if (!visible) {
    if (existing?.state === "preliminary") {
      await tx
        .update(publications)
        .set({
          state: "hidden",
          snapshot: null,
          version: sql`${publications.version} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(publications.id, existing.id));
    }
    return;
  }
  if (existing?.state === "preliminary") return;

  const snapshot = await publicationSnapshot(eventId, sportId, tx);
  const now = new Date();
  const values = {
    state: "preliminary" as const,
    snapshot,
    publishedAt: now,
    publishedByUserId: userId,
    updatedAt: now,
  };
  if (existing) {
    await tx
      .update(publications)
      .set({
        ...values,
        version: sql`${publications.version} + 1`,
      })
      .where(eq(publications.id, existing.id));
  } else {
    await tx
      .insert(publications)
      .values({ ...values, eventId, sportId, kind: "sport" });
  }
  await tx.insert(auditLogs).values({
    eventId,
    actorUserId: userId,
    action: "results.preliminary_published",
    entityType: "sport",
    entityId: sportId,
  });
}

export async function lockResultsAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventEditor(eventId);
  const acquiredAt = formData.get("acquiredAt");
  const expectedLock =
    typeof acquiredAt === "string" ? new Date(acquiredAt) : undefined;
  if (expectedLock && !Number.isFinite(expectedLock.getTime())) return;
  await getDatabase().transaction(async (tx) => {
    await acquirePublicationTransactionLock(tx, sportId);
    const [sport] = await tx
      .select()
      .from(sports)
      .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
      .for("update");
    if (sport?.resultLifecycle !== "editing") return;
    const [closedLock] = await tx
      .delete(sportLocks)
      .where(
        and(
          eq(sportLocks.sportId, sportId),
          eq(sportLocks.ownerUserId, access.user.id),
          eq(sportLocks.sessionId, access.user.sessionId),
          gt(sportLocks.expiresAt, new Date()),
          expectedLock ? eq(sportLocks.acquiredAt, expectedLock) : undefined,
        ),
      )
      .returning({ sportId: sportLocks.sportId });
    if (!closedLock) return;
    await tx
      .update(sports)
      .set({ resultLifecycle: "locked", updatedAt: new Date() })
      .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)));
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "results.locked",
      entityType: "sport",
      entityId: sportId,
    });
    if (sport.resultType === "combined_stages")
      await recalculateSportRankings(tx, sport);
    if (sport.showLivePreliminary === true) {
      await setLockedPreliminaryPublication(
        tx,
        eventId,
        sportId,
        access.user.id,
        true,
      );
    }
  });
  revalidatePath(`/haldus/uritused/${eventId}/tulemused`);
  revalidatePath(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
  revalidatePath(`/haldus/uritused/${eventId}`);
  revalidatePath(`/tulemused`);
}

async function publicationSnapshot(
  eventId: string,
  sportId: string,
  tx?: Transaction,
) {
  const data = await getSportResultData(eventId, sportId, tx);
  if (!data) return null;
  return {
    generatedAt: new Date().toISOString(),
    sportId,
    categories: data.rankedByCategory,
  };
}

export async function publishResultsAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventEditor(eventId);
  const data = await getSportResultData(eventId, sportId);
  if (!data) return;
  const conflicts = data.rows.filter(
    (row) =>
      row.entry.status !== "withdrawn" &&
      checkSportRegistration(
        data.sport,
        data.members.filter((m) => m.entryId === row.entry.id),
        row.entry.representedInstitutionId,
      ).problems.length,
  );
  if (conflicts.length)
    redirect(
      `/haldus/uritused/${eventId}/tulemused/${sportId}?error=${encodeURIComponent("Paranda enne avaldamist ala seadetele mittevastavad registreeringud.")}`,
    );

  if (
    data.sport.resultLifecycle !== "locked" &&
    data.sport.resultLifecycle !== "final"
  )
    redirect(
      `/haldus/uritused/${eventId}/tulemused/${sportId}?error=${encodeURIComponent("Enne avaldamist peata sisestamine.")}`,
    );
  if (data.sport.resultType === "manual_place") {
    for (const category of ["M", "N", "mixed"] as const) {
      const check = validateManualPlaces(
        data.rows
          .filter(
            (row) =>
              row.entry.category === category &&
              row.result.status === "valid" &&
              row.result.manualPlace != null,
          )
          .map((row) => row.result.manualPlace!),
      );
      if (!check.valid)
        redirect(
          `/haldus/uritused/${eventId}/tulemused/${sportId}?error=${encodeURIComponent(check.message)}`,
        );
    }
  }

  const state =
    data.sport.resultLifecycle === "final" ? "final" : "preliminary";
  const snapshot = await publicationSnapshot(eventId, sportId);
  const db = getDatabase();
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${`publication:sport:${sportId}`}))`,
    );
    const [currentSport] = await tx
      .select()
      .from(sports)
      .where(eq(sports.id, sportId))
      .for("update");
    if (
      !currentSport ||
      currentSport.updatedAt.getTime() !== data.sport.updatedAt.getTime() ||
      (currentSport.resultLifecycle !== "locked" &&
        currentSport.resultLifecycle !== "final")
    )
      redirect(
        `/haldus/uritused/${eventId}/tulemused/${sportId}?error=${encodeURIComponent("Ala seaded või sisestamise olek muutusid. Laadi leht uuesti ja kontrolli tulemusi enne avaldamist.")}`,
      );
    const [existing] = await tx
      .select({ id: publications.id })
      .from(publications)
      .where(
        and(eq(publications.sportId, sportId), eq(publications.kind, "sport")),
      )
      .limit(1);
    if (existing)
      await tx
        .update(publications)
        .set({
          state,
          snapshot,
          publishedAt: new Date(),
          publishedByUserId: access.user.id,
          version: sql`${publications.version} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(publications.id, existing.id));
    else
      await tx.insert(publications).values({
        eventId,
        sportId,
        kind: "sport",
        state,
        snapshot,
        publishedAt: new Date(),
        publishedByUserId: access.user.id,
      });
    if (data.sport.resultLifecycle !== "final")
      await tx
        .update(sports)
        .set({ resultLifecycle: "locked", updatedAt: new Date() })
        .where(eq(sports.id, sportId));
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action:
        state === "final"
          ? "results.final_published"
          : "results.preliminary_published",
      entityType: "sport",
      entityId: sportId,
    });
  });
  await releaseSportLock({
    sportId,
    userId: access.user.id,
    sessionId: access.user.sessionId,
  });
  revalidatePath(`/tulemused`);
  redirect(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
}

export async function takeDownAndEditAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventEditor(eventId);
  try {
    await acquireSportLock({
      eventId,
      sportId,
      userId: access.user.id,
      sessionId: access.user.sessionId,
    });
  } catch {
    return;
  }
  const db = getDatabase();
  await db.transaction(async (tx) => {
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
          eq(publications.eventId, eventId),
          eq(publications.sportId, sportId),
          eq(publications.kind, "sport"),
        ),
      );
    await tx
      .update(sports)
      .set({
        resultLifecycle: "editing",
        showLivePreliminary: false,
        updatedAt: new Date(),
      })
      .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)));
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
      action: "results.taken_down_for_editing",
      entityType: "sport",
      entityId: sportId,
    });
  });
  redirect(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
}

export async function finalizeResultsAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventEditor(eventId);
  const data = await getSportResultData(eventId, sportId);
  if (!data) return;
  const db = getDatabase();
  if (data.sport.resultLifecycle !== "locked")
    redirect(
      `/haldus/uritused/${eventId}/tulemused/${sportId}?error=${encodeURIComponent("Enne lõplikku kinnitamist peata sisestamine.")}`,
    );
  const [unresolvedImportError] = await db
    .select({ id: resultImportErrors.id })
    .from(resultImportErrors)
    .where(
      and(
        eq(resultImportErrors.sportId, sportId),
        isNull(resultImportErrors.resolvedAt),
      ),
    )
    .limit(1);
  if (unresolvedImportError)
    redirect(
      `/haldus/uritused/${eventId}/tulemused/${sportId}?error=${encodeURIComponent("Impordis on lahendamata vigaseid ridu.")}`,
    );
  const errors = validateSportForFinalization(data);
  if (errors.length > 0)
    redirect(
      `/haldus/uritused/${eventId}/tulemused/${sportId}?error=${encodeURIComponent(errors[0])}`,
    );
  const snapshot = await publicationSnapshot(eventId, sportId);
  const finalized = await db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${`publication:sport:${sportId}`}))`,
    );
    const [current] = await tx
      .select()
      .from(sports)
      .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
      .for("update");
    if (
      current?.resultLifecycle !== "locked" ||
      current.updatedAt.getTime() !== data.sport.updatedAt.getTime()
    )
      return false;
    const [existing] = await tx
      .select({ id: publications.id })
      .from(publications)
      .where(
        and(eq(publications.sportId, sportId), eq(publications.kind, "sport")),
      )
      .limit(1);
    const values = {
      state: "final" as const,
      snapshot,
      publishedAt: new Date(),
      publishedByUserId: access.user.id,
      updatedAt: new Date(),
    };
    if (existing) {
      await tx
        .update(publications)
        .set({ ...values, version: sql`${publications.version} + 1` })
        .where(eq(publications.id, existing.id));
    } else {
      await tx
        .insert(publications)
        .values({ ...values, kind: "sport", sportId, eventId });
    }
    await tx
      .update(sports)
      .set({
        resultLifecycle: "final",
        showLivePreliminary: false,
        updatedAt: new Date(),
      })
      .where(eq(sports.id, sportId));
    await tx.insert(auditLogs).values([
      {
        eventId,
        actorUserId: access.user.id,
        action: "results.finalized",
        entityType: "sport",
        entityId: sportId,
      },
      {
        eventId,
        actorUserId: access.user.id,
        action: "results.final_published",
        entityType: "sport",
        entityId: sportId,
      },
    ]);
    return true;
  });
  if (!finalized)
    redirect(
      `/haldus/uritused/${eventId}/tulemused/${sportId}?error=${encodeURIComponent("Ala olek muutus. Kontrolli tulemusi ja proovi uuesti.")}`,
    );
  await releaseSportLock({
    sportId,
    userId: access.user.id,
    sessionId: access.user.sessionId,
  });
  revalidatePath(`/tulemused`);
  redirect(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
}

export async function heartbeatSportLockAction(
  eventId: string,
  sportId: string,
): Promise<boolean> {
  const access = await requireEventEditor(eventId);
  const [sport] = await getDatabase()
    .select({ id: sports.id })
    .from(sports)
    .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
    .limit(1);
  if (!sport) return false;
  return renewSportLock({
    sportId,
    userId: access.user.id,
    sessionId: access.user.sessionId,
  });
}

export async function setLivePreliminaryAction(
  eventId: string,
  sportId: string,
  visible: boolean,
): Promise<boolean> {
  const access = await requireEventEditor(eventId);
  const saved = await getDatabase().transaction(async (tx) => {
    await acquirePublicationTransactionLock(tx, sportId);
    const [sport] = await tx
      .select()
      .from(sports)
      .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
      .for("update");
    if (!sport || sport.resultLifecycle === "final") return false;
    if (sport.showLivePreliminary === visible) return true;
    await tx
      .update(sports)
      .set({ showLivePreliminary: visible, updatedAt: new Date() })
      .where(eq(sports.id, sportId));
    if (sport.resultLifecycle === "locked") {
      await setLockedPreliminaryPublication(
        tx,
        eventId,
        sportId,
        access.user.id,
        visible,
      );
    }
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: visible
        ? "results.live_preliminary_enabled"
        : "results.live_preliminary_disabled",
      entityType: "sport",
      entityId: sportId,
    });
    return true;
  });
  if (saved) {
    revalidatePath(`/haldus/uritused/${eventId}`);
    revalidatePath(`/tulemused`);
  }
  return saved;
}
