"use server";

import { and, eq, max, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEventAdmin, requireEventEditor } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { auditLogs, events, sports } from "@/db/schema";
import {
  changeSportSettings,
  type SettingsChangeState,
} from "@/sports/settings";
import { parseEstonianDateTimeLocal } from "@/domain/datetime";
import { normalizeSportName, sportInputSchema } from "@/domain/sport";
import { sportResultSettingsFromOption } from "@/domain/sport-result-option";

function combinedStagesFromForm(data: FormData) {
  if (data.get("resultType") !== "combined_stages") return undefined;
  const count = Number(data.get("combinedStageCount"));
  if (!Number.isInteger(count) || count < 2 || count > 30) return [];
  return Array.from({ length: count }, (_, index) => {
    const kind = data.get("stageKind" + index);
    return {
      kind,
      unit:
        kind === "distance"
          ? (data.get("stageUnit" + index) ?? "m")
          : undefined,
      name: String(data.get("stageName" + index) ?? "").trim() || undefined,
      direction:
        kind === "place" ? "ascending" : data.get("stageDirection" + index),
    };
  });
}

async function scheduleError(
  eventId: string,
  startsAt: Date,
  endsAt: Date | null,
) {
  if (endsAt && Number.isNaN(endsAt.getTime()))
    return "Sisesta korrektne lõpuaeg.";
  if (endsAt && endsAt < startsAt)
    return "Spordiala lõpp ei saa olla algusest varasem.";
  const [event] = await getDatabase()
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event?.startsAt || !event?.endsAt)
    return "Määra esmalt ürituse seadetes algus- ja lõpuaeg.";
  if (startsAt < event.startsAt || startsAt > event.endsAt)
    return "Spordiala algus peab jääma ürituse alguse ja lõpu vahele.";
  if (endsAt && endsAt > event.endsAt)
    return "Spordiala lõpp peab jääma ürituse toimumisaja sisse.";
  return null;
}

export type CreateSportState = {
  error?: string;
  fields?: Record<string, string>;
};

async function eventIsFinished(eventId: string): Promise<boolean> {
  const [event] = await getDatabase()
    .select({ status: events.status })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  return !event || event.status === "finished";
}

export async function createSportAction(
  _previous: CreateSportState,
  formData: FormData,
): Promise<CreateSportState> {
  const eventId = String(formData.get("eventId") ?? "");
  const access = await requireEventEditor(eventId);
  const raw = {
    tournamentUrl: String(formData.get("tournamentUrl") ?? ""),
    name: String(formData.get("name") ?? ""),
    startsAt: parseEstonianDateTimeLocal(
      String(formData.get("startsAt") ?? ""),
    ),
    sexMode: String(formData.get("sexMode") ?? ""),
    form: String(formData.get("form") ?? ""),
    hasFinalRound: formData.get("hasFinalRound") === "on",
    allowMixedInstitutions: formData.get("allowMixedInstitutions") === "on",
    teamMinWomen: formData.get("teamMinWomen") || undefined,
    teamMaxSize: formData.get("teamMaxSize")
      ? String(formData.get("teamMaxSize"))
      : undefined,
    teamMinSize: formData.get("teamMinSize")
      ? String(formData.get("teamMinSize"))
      : undefined,
    pointsSegmentsCount: formData.get("pointsSegmentsCount")
      ? String(formData.get("pointsSegmentsCount"))
      : undefined,
    ...sportResultSettingsFromOption(String(formData.get("resultType") ?? "")),
    pointsDirection: formData.get("pointsDirection")
      ? String(formData.get("pointsDirection"))
      : undefined,
    distanceUnit:
      formData.get("resultType") === "distance"
        ? (formData.get("distanceUnit") ?? "m")
        : undefined,
    timeDirection: formData.get("timeDirection") || undefined,
    combinedStages: combinedStagesFromForm(formData),
    combinedPrimary: formData.get("combinedPrimary")
      ? String(formData.get("combinedPrimary"))
      : undefined,
    allowRectorDoublePoints: formData.get("allowRectorDoublePoints") === "on",
    includeInPerformance: formData.get("includeInPerformance") === "on",
    openToRepresentatives: formData.get("openToRepresentatives") === "on",
  };
  const parsed = sportInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Kontrolli spordiala seadeid.",
      fields: Object.fromEntries(
        Object.entries(raw).flatMap(([key, value]) =>
          typeof value === "string" ? [[key, value]] : [],
        ),
      ),
    };
  }

  const endsAt = parseEstonianDateTimeLocal(
    String(formData.get("endsAt") ?? ""),
  );
  const error = await scheduleError(eventId, parsed.data.startsAt, endsAt);
  if (error) return { error };
  const db = getDatabase();
  try {
    const sportId = await db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext(${"sport-order:" + eventId}))`,
      );
      const [{ lastOrder }] = await tx
        .select({ lastOrder: max(sports.displayOrder) })
        .from(sports)
        .where(eq(sports.eventId, eventId));
      const [sport] = await tx
        .insert(sports)
        .values({
          eventId,
          tournamentUrl: parsed.data.tournamentUrl || null,
          name: parsed.data.name,
          normalizedName: normalizeSportName(parsed.data.name),
          displayOrder: (lastOrder ?? 0) + 1,
          startsAt: parsed.data.startsAt,
          endsAt,
          form: parsed.data.form,
          sexMode: parsed.data.sexMode,
          teamMaxSize: parsed.data.teamMaxSize,
          teamMinSize: parsed.data.teamMinSize,
          teamMinWomen: parsed.data.teamMinWomen,
          allowMixedInstitutions: parsed.data.allowMixedInstitutions,
          hasFinalRound: parsed.data.hasFinalRound,
          pointsSegmentsCount: parsed.data.pointsSegmentsCount,
          resultType: parsed.data.resultType,
          pointsDirection: parsed.data.pointsDirection,
          distanceUnit: parsed.data.distanceUnit,
          timeDirection: parsed.data.timeDirection,
          combinedStages: parsed.data.combinedStages,
          allowRectorDoublePoints: parsed.data.allowRectorDoublePoints,
          combinedPrimary: parsed.data.combinedPrimary,
          timeHasSeparateStart: parsed.data.timeHasSeparateStart,
          includeInPerformance: parsed.data.includeInPerformance,
          openToRepresentatives: parsed.data.openToRepresentatives,
        })
        .returning({ id: sports.id });
      await tx.execute(sql`select renumber_sports(${eventId}::uuid)`);
      await tx.insert(auditLogs).values({
        eventId,
        actorUserId: access.user.id,
        action: "sport.created",
        entityType: "sport",
        entityId: sport.id,
        nextValue: parsed.data,
      });
      return sport.id;
    });
    redirect(`/haldus/uritused/${eventId}/spordialad/${sportId}`);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    const cause = error instanceof Error ? (error.cause ?? error) : error;
    if (
      cause &&
      typeof cause === "object" &&
      "code" in cause &&
      cause.code === "23505" &&
      "constraint_name" in cause &&
      cause.constraint_name === "sports_event_name_unique"
    ) {
      return { error: "Sama nimega spordiala on sellel üritusel juba olemas." };
    }
    console.error("Spordiala lisamine ebaõnnestus.", {
      eventId,
      code:
        cause && typeof cause === "object" && "code" in cause
          ? cause.code
          : undefined,
      constraint:
        cause && typeof cause === "object" && "constraint_name" in cause
          ? cause.constraint_name
          : undefined,
    });
    return { error: "Spordiala salvestamine ebaõnnestus. Proovi uuesti." };
  }
}

export type SportActionState = { error?: string; success?: string };

function sportRaw(formData: FormData) {
  return {
    tournamentUrl: String(formData.get("tournamentUrl") ?? ""),
    name: String(formData.get("name") ?? ""),
    startsAt: parseEstonianDateTimeLocal(
      String(formData.get("startsAt") ?? ""),
    ),
    sexMode: String(formData.get("sexMode") ?? ""),
    form: String(formData.get("form") ?? ""),
    hasFinalRound: formData.get("hasFinalRound") === "on",
    allowMixedInstitutions: formData.get("allowMixedInstitutions") === "on",
    teamMinWomen: formData.get("teamMinWomen") || undefined,
    teamMaxSize: formData.get("teamMaxSize")
      ? String(formData.get("teamMaxSize"))
      : undefined,
    teamMinSize: formData.get("teamMinSize")
      ? String(formData.get("teamMinSize"))
      : undefined,
    pointsSegmentsCount: formData.get("pointsSegmentsCount")
      ? String(formData.get("pointsSegmentsCount"))
      : undefined,
    ...sportResultSettingsFromOption(String(formData.get("resultType") ?? "")),
    pointsDirection: formData.get("pointsDirection")
      ? String(formData.get("pointsDirection"))
      : undefined,
    distanceUnit:
      formData.get("resultType") === "distance"
        ? (formData.get("distanceUnit") ?? "m")
        : undefined,
    timeDirection: formData.get("timeDirection") || undefined,
    combinedStages: combinedStagesFromForm(formData),
    combinedPrimary: formData.get("combinedPrimary")
      ? String(formData.get("combinedPrimary"))
      : undefined,
    allowRectorDoublePoints: formData.get("allowRectorDoublePoints") === "on",
    includeInPerformance: formData.get("includeInPerformance") === "on",
    openToRepresentatives: formData.get("openToRepresentatives") === "on",
  };
}

export async function updateSportBaseAction(
  _previous: SettingsChangeState,
  formData: FormData,
): Promise<SettingsChangeState> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventEditor(eventId);
  const parsed = sportInputSchema.safeParse(sportRaw(formData));
  if (!parsed.success)
    return {
      error: parsed.error.issues[0]?.message ?? "Kontrolli spordiala seadeid.",
    };
  let state: SettingsChangeState;
  try {
    state = await changeSportSettings({
      eventId,
      sportId,
      actorId: access.user.id,
      settings: parsed.data,
      confirmation: String(formData.get("confirmSettingsChange") ?? ""),
    });
  } catch {
    return {
      error:
        "Seadete salvestamine ebaõnnestus. Kontrolli, et ala nimi pole juba kasutusel, ja proovi uuesti.",
    };
  }
  if (state.success) {
    revalidatePath(`/haldus/uritused/${eventId}`, "layout");
    revalidatePath("/v", "layout");
  }
  return state;
}

export async function updateSportScheduleAction(
  _previous: SportActionState,
  formData: FormData,
): Promise<SportActionState> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const startsAt = parseEstonianDateTimeLocal(
    String(formData.get("startsAt") ?? ""),
  );
  const confirmedReopen = formData.get("confirmReopen") === "on";
  const access = await requireEventEditor(eventId);
  if (Number.isNaN(startsAt.getTime()))
    return { error: "Sisesta korrektne algusaeg." };
  const db = getDatabase();
  const [sport] = await db
    .select()
    .from(sports)
    .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
    .limit(1);
  if (!sport) return { error: "Spordiala ei leitud." };
  const endValue = String(formData.get("endsAt") ?? "");
  const endsAt = endValue ? parseEstonianDateTimeLocal(endValue) : null;
  const error = await scheduleError(eventId, startsAt, endsAt);
  if (error) return { error };
  const deadlineOffset = sport.registrationDeadlineMinutes * 60 * 1000;
  const oldDeadline = sport.startsAt.getTime() - deadlineOffset;
  const newDeadline = startsAt.getTime() - deadlineOffset;
  if (
    sport.openToRepresentatives &&
    oldDeadline <= Date.now() &&
    newDeadline > Date.now() &&
    !confirmedReopen
  ) {
    return {
      error:
        "Uus algusaeg avaks esindajate registreerimise uuesti. Märgi kinnitus ja salvesta veel kord.",
    };
  }
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${"sport-order:" + eventId}))`,
    );
    await tx
      .update(sports)
      .set({ startsAt, endsAt, updatedAt: new Date() })
      .where(eq(sports.id, sportId));
    await tx.execute(sql`select renumber_sports(${eventId}::uuid)`);
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "sport.start_time_updated",
      entityType: "sport",
      entityId: sportId,
      previousValue: { startsAt: sport.startsAt, endsAt: sport.endsAt },
      nextValue: { startsAt, endsAt },
    });
  });
  revalidatePath(`/haldus/uritused/${eventId}/spordialad/${sportId}`);
  revalidatePath(`/haldus/uritused/${eventId}/spordialad`);
  return { success: "Spordiala toimumisaeg salvestatud." };
}

export async function toggleSportRegistrationPauseAction(
  formData: FormData,
): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventAdmin(eventId);
  if (await eventIsFinished(eventId)) return;
  const db = getDatabase();
  const [sport] = await db
    .select()
    .from(sports)
    .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
    .limit(1);
  if (!sport) return;
  await db.transaction(async (tx) => {
    await tx
      .update(sports)
      .set({
        registrationPaused: !sport.registrationPaused,
        updatedAt: new Date(),
      })
      .where(eq(sports.id, sportId));
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: sport.registrationPaused
        ? "sport.registration_resumed"
        : "sport.registration_paused",
      entityType: "sport",
      entityId: sportId,
    });
  });
  revalidatePath(`/haldus/uritused/${eventId}/spordialad/${sportId}`);
}

export async function toggleEventRegistrationAction(
  formData: FormData,
): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  const access = await requireEventAdmin(eventId);
  const db = getDatabase();
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event) return;
  if (event.status === "finished") return;
  await db.transaction(async (tx) => {
    await tx
      .update(events)
      .set({
        representativeRegistrationOpen: !event.representativeRegistrationOpen,
        updatedAt: new Date(),
      })
      .where(eq(events.id, eventId));
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: event.representativeRegistrationOpen
        ? "event.registration_closed"
        : "event.registration_opened",
      entityType: "event",
      entityId: eventId,
    });
  });
  revalidatePath(`/haldus/uritused/${eventId}`);
  revalidatePath(`/haldus/uritused/${eventId}/registreerimine`);
  revalidatePath(`/haldus/uritused/${eventId}/spordialad`);
}

export async function deleteSportAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  const access = await requireEventAdmin(eventId);
  if (await eventIsFinished(eventId)) return;
  const db = getDatabase();
  const [sport] = await db
    .select()
    .from(sports)
    .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
    .limit(1);
  if (!sport || confirmation !== sport.name) return;

  await db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${"sport-order:" + eventId}))`,
    );
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "sport.deleted",
      entityType: "sport",
      entityId: sport.id,
      previousValue: { name: sport.name, settings: sport },
    });
    await tx.delete(sports).where(eq(sports.id, sport.id));
    await tx.execute(sql`select renumber_sports(${eventId}::uuid)`);
  });
  redirect(`/haldus/uritused/${eventId}/spordialad`);
}
