"use server";

import { and, eq, gt, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEventEditor } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  auditLogs,
  entries,
  entryMembers,
  exportJobs,
  participants,
  publications,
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
  calculateElapsed,
  timePartsToCentiseconds,
} from "@/domain/results-ranking";
import { validateManualPlaces } from "@/domain/scoring";
import { normalizeSportName } from "@/domain/sport";
import {
  acquireSportLock,
  releaseSportLock,
  SportLockError,
} from "@/registration/lock-service";
import {
  getSportResultData,
  recalculateSportRankings,
  validateSportForFinalization,
} from "@/results/service";

export type ResultActionState = { error?: string; success?: string };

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
  if (publication && publication.state !== "hidden")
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
  await getDatabase()
    .update(sports)
    .set({ resultLifecycle: "editing", updatedAt: new Date() })
    .where(eq(sports.id, sportId));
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
  const requestedStatus = String(formData.get("status") ?? "valid");
  if (!new Set(["missing", "valid", "dsq", "dns"]).has(requestedStatus))
    return { error: "Tundmatu tulemuse olek." };
  const points = nullableNumber(formData.get("points"));
  const manualPlace = nullableNumber(formData.get("manualPlace"));
  const startCentiseconds = timeValue(formData, "start");
  const finishCentiseconds = timeValue(formData, "finish");
  if (
    [points, manualPlace].some(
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
  const hasAnyValue =
    points != null ||
    manualPlace != null ||
    startCentiseconds != null ||
    finishCentiseconds != null;
  const status = (
    terminal || explicitlyMissing
      ? requestedStatus
      : hasAnyValue
        ? "valid"
        : "missing"
  ) as "missing" | "valid" | "dsq" | "dns";
  let conflict = false;
  await db.transaction(async (tx) => {
    const updated = await tx
      .update(results)
      .set({
        status,
        points: clearValues || points == null ? null : String(points),
        manualPlace: clearValues || manualPlace == null ? null : manualPlace,
        startCentiseconds: clearValues ? null : startCentiseconds,
        finishCentiseconds: clearValues ? null : finishCentiseconds,
        elapsedCentiseconds: elapsed,
        version: sql`${results.version} + 1`,
        updatedAt: new Date(),
      })
      .where(and(eq(results.entryId, entryId), eq(results.version, version)))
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
        points,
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
  return { success: "Tulemus salvestatud." };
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
    .select({ participantId: entryMembers.participantId })
    .from(entryMembers)
    .innerJoin(entries, eq(entries.id, entryMembers.entryId))
    .where(
      and(eq(entries.sportId, input.sport.id), ne(entries.status, "withdrawn")),
    );
  const existingParticipantIds = new Set(
    existingMembers.map((row) => row.participantId),
  );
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
      if (
        input.sport.form === "individual" &&
        memberRows.some((participant) =>
          existingParticipantIds.has(participant.id),
        )
      )
        errors.push(
          "Selle ID-ga tulemus on alal juba olemas; olemasolevat tulemust ei kirjutatud üle.",
        );
      const normalizedTeamName = parsed.teamName
        ? normalizeSportName(parsed.teamName)
        : null;
      if (normalizedTeamName && existingTeams.has(normalizedTeamName))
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
      const representedInstitutionId = memberRows[0].institutionId!;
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
      const terminal = parsed.status === "dsq" || parsed.status === "dns";
      await tx.insert(results).values({
        entryId: entry.id,
        status: parsed.status,
        points:
          terminal || parsed.points == null ? null : String(parsed.points),
        manualPlace: terminal ? null : parsed.manualPlace,
        startCentiseconds: terminal ? null : parsed.startCentiseconds,
        finishCentiseconds: terminal ? null : parsed.finishCentiseconds,
        elapsedCentiseconds: terminal ? null : elapsed,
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
      manualPlace: null,
      startCentiseconds: null,
      finishCentiseconds: null,
      errors:
        team && cells.slice(1).filter(Boolean).length < 2
          ? ["Võistkonnas peab olema vähemalt 2 liiget."]
          : team &&
              cells.slice(1).filter(Boolean).length > (sport.teamMaxSize ?? 10)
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

export async function lockResultsAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventEditor(eventId);
  if (!(await hasOwnLock(sportId, access.user.id, access.user.sessionId)))
    return;
  await getDatabase().transaction(async (tx) => {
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
  });
  await releaseSportLock({
    sportId,
    userId: access.user.id,
    sessionId: access.user.sessionId,
  });
  redirect(`/haldus/uritused/${eventId}/tulemused`);
}

async function publicationSnapshot(eventId: string, sportId: string) {
  const data = await getSportResultData(eventId, sportId);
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
  if (
    data.sport.resultLifecycle === "editing" &&
    !(await hasOwnLock(sportId, access.user.id, access.user.sessionId))
  )
    return;
  const state =
    data.sport.resultLifecycle === "final" ? "final" : "preliminary";
  const snapshot = await publicationSnapshot(eventId, sportId);
  const db = getDatabase();
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${`publication:sport:${sportId}`}))`,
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
        and(eq(publications.sportId, sportId), eq(publications.kind, "sport")),
      );
    await tx
      .update(sports)
      .set({ resultLifecycle: "editing", updatedAt: new Date() })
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
  const [unresolvedImportError] = await getDatabase()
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
  if (
    data.sport.resultLifecycle === "editing" &&
    !(await hasOwnLock(sportId, access.user.id, access.user.sessionId))
  )
    return;
  await getDatabase().transaction(async (tx) => {
    await tx
      .update(publications)
      .set({
        state: "hidden",
        snapshot: null,
        version: sql`${publications.version} + 1`,
        updatedAt: new Date(),
      })
      .where(
        and(eq(publications.sportId, sportId), eq(publications.kind, "sport")),
      );
    await tx
      .update(sports)
      .set({ resultLifecycle: "final", updatedAt: new Date() })
      .where(eq(sports.id, sportId));
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "results.finalized",
      entityType: "sport",
      entityId: sportId,
    });
  });
  await releaseSportLock({
    sportId,
    userId: access.user.id,
    sessionId: access.user.sessionId,
  });
  redirect(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
}
