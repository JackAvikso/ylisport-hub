"use server";

import { and, eq, gt, isNull, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEventEditor } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { auditLogs, exportJobs, publications, results, sportLocks, sports } from "@/db/schema";
import { calculateElapsed, timePartsToCentiseconds } from "@/domain/results-ranking";
import { validateManualPlaces } from "@/domain/scoring";
import { acquireSportLock, releaseSportLock, SportLockError } from "@/registration/lock-service";
import { getSportResultData, recalculateSportRankings, validateSportForFinalization } from "@/results/service";

export type ResultActionState = { error?: string; success?: string };

function nullableNumber(value: FormDataEntryValue | null): number | null {
  const text = String(value ?? "").trim().replace(",", ".");
  if (!text) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : Number.NaN;
}

function timeValue(formData: FormData, prefix: string): number | null | undefined {
  const hourText = String(formData.get(`${prefix}Hour`) ?? "").trim();
  const minuteText = String(formData.get(`${prefix}Minute`) ?? "").trim();
  const secondText = String(formData.get(`${prefix}Second`) ?? "").trim().replace(",", ".");
  if (!hourText && !minuteText && !secondText) return null;
  const value = timePartsToCentiseconds(Number(hourText || 0), Number(minuteText || 0), Number(secondText || 0));
  return value == null ? undefined : value;
}

async function hasOwnLock(sportId: string, userId: string, sessionId: string): Promise<boolean> {
  const [row] = await getDatabase().select({ sportId: sportLocks.sportId }).from(sportLocks).where(and(eq(sportLocks.sportId, sportId), eq(sportLocks.ownerUserId, userId), eq(sportLocks.sessionId, sessionId), gt(sportLocks.expiresAt, new Date()))).limit(1);
  return Boolean(row);
}

export async function openResultEditorAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get("eventId") ?? ""); const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventEditor(eventId);
  const [sport] = await getDatabase().select().from(sports).where(and(eq(sports.id, sportId), eq(sports.eventId, eventId))).limit(1);
  if (!sport) redirect(`/haldus/uritused/${eventId}/tulemused?error=${encodeURIComponent("Spordiala ei leitud.")}`);
  if (sport.resultLifecycle === "final") redirect(`/haldus/uritused/${eventId}/tulemused?error=${encodeURIComponent("Lõplikud tulemused tuleb enne taasavada.")}`);
  const [publication] = await getDatabase().select({ state: publications.state }).from(publications).where(and(eq(publications.sportId, sportId), eq(publications.kind, "sport"))).limit(1);
  if (publication && publication.state !== "hidden") redirect(`/haldus/uritused/${eventId}/tulemused?error=${encodeURIComponent("Avaldatud tulemused tuleb enne avalikust maha võtta.")}`);
  try { await acquireSportLock({ eventId, sportId, userId: access.user.id, sessionId: access.user.sessionId }); }
  catch (error) { redirect(`/haldus/uritused/${eventId}/tulemused?error=${encodeURIComponent(error instanceof SportLockError ? error.message : "Muutmislukku ei õnnestunud võtta.")}`); }
  await getDatabase().update(sports).set({ resultLifecycle: "editing", updatedAt: new Date() }).where(eq(sports.id, sportId));
  redirect(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
}

export async function saveResultAction(_previous: ResultActionState, formData: FormData): Promise<ResultActionState> {
  const eventId = String(formData.get("eventId") ?? ""); const sportId = String(formData.get("sportId") ?? ""); const entryId = String(formData.get("entryId") ?? "");
  const version = Number(formData.get("version"));
  const access = await requireEventEditor(eventId);
  if (!(await hasOwnLock(sportId, access.user.id, access.user.sessionId))) return { error: "Sisestuslukk on aegunud. Ava ala uuesti." };
  const db = getDatabase();
  const [sport] = await db.select().from(sports).where(and(eq(sports.id, sportId), eq(sports.eventId, eventId), eq(sports.resultLifecycle, "editing"))).limit(1);
  if (!sport) return { error: "Spordiala ei ole muutmiseks avatud." };
  const requestedStatus = String(formData.get("status") ?? "valid");
  if (!new Set(["missing", "valid", "dsq", "dns"]).has(requestedStatus)) return { error: "Tundmatu tulemuse olek." };
  const points = nullableNumber(formData.get("points"));
  const manualPlace = nullableNumber(formData.get("manualPlace"));
  const startCentiseconds = timeValue(formData, "start");
  const finishCentiseconds = timeValue(formData, "finish");
  if ([points, manualPlace].some((value) => value != null && Number.isNaN(value)) || startCentiseconds === undefined || finishCentiseconds === undefined) return { error: "Kontrolli sisestatud arve ja ajavälju." };
  if (manualPlace != null && (!Number.isInteger(manualPlace) || manualPlace < 1)) return { error: "Koht peab olema positiivne täisarv." };
  const terminal = requestedStatus === "dsq" || requestedStatus === "dns";
  const explicitlyMissing = requestedStatus === "missing";
  const clearValues = terminal || explicitlyMissing;
  const elapsed = clearValues ? null : calculateElapsed(startCentiseconds ?? null, finishCentiseconds ?? null, sport.timeHasSeparateStart);
  const hasAnyValue = points != null || manualPlace != null || startCentiseconds != null || finishCentiseconds != null;
  const status = (terminal || explicitlyMissing ? requestedStatus : hasAnyValue ? "valid" : "missing") as "missing" | "valid" | "dsq" | "dns";
  let conflict = false;
  await db.transaction(async (tx) => {
    const updated = await tx.update(results).set({ status, points: clearValues || points == null ? null : String(points), manualPlace: clearValues || manualPlace == null ? null : manualPlace, startCentiseconds: clearValues ? null : startCentiseconds, finishCentiseconds: clearValues ? null : finishCentiseconds, elapsedCentiseconds: elapsed, version: sql`${results.version} + 1`, updatedAt: new Date() }).where(and(eq(results.entryId, entryId), eq(results.version, version))).returning({ id: results.id });
    if (updated.length === 0) { conflict = true; return; }
    await recalculateSportRankings(tx, sport);
    await tx.insert(auditLogs).values({ eventId, actorUserId: access.user.id, action: "result.updated", entityType: "entry", entityId: entryId, nextValue: { status, points, manualPlace, startCentiseconds, finishCentiseconds, elapsed } });
  });
  if (conflict) return { error: "Seda tulemust muudeti teises aknas. Värskenda lehte ja proovi uuesti." };
  revalidatePath(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
  return { success: "Tulemus salvestatud." };
}

export async function lockResultsAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get("eventId") ?? ""); const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventEditor(eventId);
  if (!(await hasOwnLock(sportId, access.user.id, access.user.sessionId))) return;
  await getDatabase().transaction(async (tx) => {
    await tx.update(sports).set({ resultLifecycle: "locked", updatedAt: new Date() }).where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)));
    await tx.insert(auditLogs).values({ eventId, actorUserId: access.user.id, action: "results.locked", entityType: "sport", entityId: sportId });
  });
  await releaseSportLock({ sportId, userId: access.user.id, sessionId: access.user.sessionId });
  redirect(`/haldus/uritused/${eventId}/tulemused`);
}

async function publicationSnapshot(eventId: string, sportId: string) {
  const data = await getSportResultData(eventId, sportId);
  if (!data) return null;
  return { generatedAt: new Date().toISOString(), sportId, categories: data.rankedByCategory };
}

export async function publishResultsAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get("eventId") ?? ""); const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventEditor(eventId);
  const data = await getSportResultData(eventId, sportId);
  if (!data) return;
  if (data.sport.resultType === "manual_place") {
    for (const category of ["M", "N", "mixed"] as const) {
      const check = validateManualPlaces(data.rows.filter((row) => row.entry.category === category && row.result.status === "valid" && row.result.manualPlace != null).map((row) => row.result.manualPlace!));
      if (!check.valid) redirect(`/haldus/uritused/${eventId}/tulemused/${sportId}?error=${encodeURIComponent(check.message)}`);
    }
  }
  if (data.sport.resultLifecycle === "editing" && !(await hasOwnLock(sportId, access.user.id, access.user.sessionId))) return;
  const state = data.sport.resultLifecycle === "final" ? "final" : "preliminary";
  const snapshot = await publicationSnapshot(eventId, sportId);
  const db = getDatabase();
  await db.transaction(async (tx) => {
    const [existing] = await tx.select({ id: publications.id }).from(publications).where(and(eq(publications.sportId, sportId), eq(publications.kind, "sport"))).limit(1);
    if (existing) await tx.update(publications).set({ state, snapshot, publishedAt: new Date(), publishedByUserId: access.user.id, version: sql`${publications.version} + 1`, updatedAt: new Date() }).where(eq(publications.id, existing.id));
    else await tx.insert(publications).values({ eventId, sportId, kind: "sport", state, snapshot, publishedAt: new Date(), publishedByUserId: access.user.id });
    if (data.sport.resultLifecycle !== "final") await tx.update(sports).set({ resultLifecycle: "locked", updatedAt: new Date() }).where(eq(sports.id, sportId));
    await tx.insert(auditLogs).values({ eventId, actorUserId: access.user.id, action: state === "final" ? "results.final_published" : "results.preliminary_published", entityType: "sport", entityId: sportId });
  });
  await releaseSportLock({ sportId, userId: access.user.id, sessionId: access.user.sessionId });
  revalidatePath(`/tulemused`);
  redirect(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
}

export async function takeDownAndEditAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get("eventId") ?? ""); const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventEditor(eventId);
  try { await acquireSportLock({ eventId, sportId, userId: access.user.id, sessionId: access.user.sessionId }); } catch { return; }
  const db = getDatabase();
  await db.transaction(async (tx) => {
    await tx.update(publications).set({ state: "hidden", snapshot: null, version: sql`${publications.version} + 1`, updatedAt: new Date() }).where(and(eq(publications.sportId, sportId), eq(publications.kind, "sport")));
    await tx.update(sports).set({ resultLifecycle: "editing", updatedAt: new Date() }).where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)));
    await tx.update(exportJobs).set({ invalidatedAt: new Date() }).where(and(eq(exportJobs.eventId, eventId), or(eq(exportJobs.sportId, sportId), isNull(exportJobs.sportId))));
    await tx.insert(auditLogs).values({ eventId, actorUserId: access.user.id, action: "results.taken_down_for_editing", entityType: "sport", entityId: sportId });
  });
  redirect(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
}

export async function finalizeResultsAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get("eventId") ?? ""); const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventEditor(eventId);
  const data = await getSportResultData(eventId, sportId);
  if (!data) return;
  const errors = validateSportForFinalization(data);
  if (errors.length > 0) redirect(`/haldus/uritused/${eventId}/tulemused/${sportId}?error=${encodeURIComponent(errors[0])}`);
  if (data.sport.resultLifecycle === "editing" && !(await hasOwnLock(sportId, access.user.id, access.user.sessionId))) return;
  await getDatabase().transaction(async (tx) => {
    await tx.update(publications).set({ state: "hidden", snapshot: null, version: sql`${publications.version} + 1`, updatedAt: new Date() }).where(and(eq(publications.sportId, sportId), eq(publications.kind, "sport")));
    await tx.update(sports).set({ resultLifecycle: "final", updatedAt: new Date() }).where(eq(sports.id, sportId));
    await tx.insert(auditLogs).values({ eventId, actorUserId: access.user.id, action: "results.finalized", entityType: "sport", entityId: sportId });
  });
  await releaseSportLock({ sportId, userId: access.user.id, sessionId: access.user.sessionId });
  redirect(`/haldus/uritused/${eventId}/tulemused/${sportId}`);
}
