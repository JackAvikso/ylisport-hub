"use server";

import { and, asc, count, desc, eq, gt, lt, max, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEventAdmin, requireEventEditor } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { auditLogs, entries, entryMembers, events, sports } from "@/db/schema";
import { parseEstonianDateTimeLocal } from "@/domain/datetime";
import { normalizeSportName, sportInputSchema } from "@/domain/sport";
import { sportResultSettingsFromOption } from "@/domain/sport-result-option";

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
    name: String(formData.get("name") ?? ""),
    startsAt: parseEstonianDateTimeLocal(
      String(formData.get("startsAt") ?? ""),
    ),
    sexMode: String(formData.get("sexMode") ?? ""),
    form: String(formData.get("form") ?? ""),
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
    combinedPrimary: formData.get("combinedPrimary")
      ? String(formData.get("combinedPrimary"))
      : undefined,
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

  const db = getDatabase();
  try {
    const sportId = await db.transaction(async (tx) => {
      const [{ lastOrder }] = await tx
        .select({ lastOrder: max(sports.displayOrder) })
        .from(sports)
        .where(eq(sports.eventId, eventId));
      const [sport] = await tx
        .insert(sports)
        .values({
          eventId,
          name: parsed.data.name,
          normalizedName: normalizeSportName(parsed.data.name),
          displayOrder: (lastOrder ?? 0) + 1,
          startsAt: parsed.data.startsAt,
          form: parsed.data.form,
          sexMode: parsed.data.sexMode,
          teamMaxSize: parsed.data.teamMaxSize,
          teamMinSize: parsed.data.teamMinSize,
          pointsSegmentsCount: parsed.data.pointsSegmentsCount,
          resultType: parsed.data.resultType,
          pointsDirection: parsed.data.pointsDirection,
          combinedPrimary: parsed.data.combinedPrimary,
          timeHasSeparateStart: parsed.data.timeHasSeparateStart,
          includeInPerformance: parsed.data.includeInPerformance,
          openToRepresentatives: parsed.data.openToRepresentatives,
        })
        .returning({ id: sports.id });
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
    return { error: "Sama nimega spordiala on sellel üritusel juba olemas." };
  }
}

export type SportActionState = { error?: string; success?: string };

export async function updateSportTeamSizeAction(
  _previous: SportActionState,
  formData: FormData,
): Promise<SportActionState> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventEditor(eventId);
  const minimum = Number(formData.get("teamMinSize"));
  const maximum = Number(formData.get("teamMaxSize"));
  if (
    !Number.isInteger(minimum) ||
    !Number.isInteger(maximum) ||
    minimum < 2 ||
    maximum > 50 ||
    minimum > maximum
  )
    return {
      error:
        "Määra võistkonna miinimum ja maksimum vahemikus 2–50; miinimum ei tohi ületada maksimumi.",
    };
  const db = getDatabase();
  const [sport] = await db
    .select()
    .from(sports)
    .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
    .limit(1);
  if (!sport || sport.form !== "team")
    return { error: "Võistkondlikku spordiala ei leitud." };
  let sizeConflict = false;
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`team-size:${sportId}`}, 0))`,
    );
    const membershipCounts = await tx
      .select({
        entryId: entries.id,
        members: count(entryMembers.participantId),
      })
      .from(entries)
      .leftJoin(entryMembers, eq(entryMembers.entryId, entries.id))
      .where(and(eq(entries.sportId, sportId), ne(entries.status, "withdrawn")))
      .groupBy(entries.id);
    if (
      membershipCounts.some(
        (row) => row.members < minimum || row.members > maximum,
      )
    ) {
      sizeConflict = true;
      return;
    }
    await tx
      .update(sports)
      .set({
        teamMinSize: minimum,
        teamMaxSize: maximum,
        updatedAt: new Date(),
      })
      .where(eq(sports.id, sportId));
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "sport.team_size_updated",
      entityType: "sport",
      entityId: sportId,
      previousValue: {
        minimum: sport.teamMinSize,
        maximum: sport.teamMaxSize,
      },
      nextValue: { minimum, maximum },
    });
  });
  if (sizeConflict)
    return {
      error:
        "Olemasoleva võistkonna liikmete arv jääks uute piiride välja. Muuda esmalt võistkonna koosseisu.",
    };
  revalidatePath(`/haldus/uritused/${eventId}/spordialad/${sportId}`);
  return { success: "Võistkonna suuruse piirid salvestatud." };
}

function sportRaw(formData: FormData) {
  return {
    name: String(formData.get("name") ?? ""),
    startsAt: parseEstonianDateTimeLocal(
      String(formData.get("startsAt") ?? ""),
    ),
    sexMode: String(formData.get("sexMode") ?? ""),
    form: String(formData.get("form") ?? ""),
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
    combinedPrimary: formData.get("combinedPrimary")
      ? String(formData.get("combinedPrimary"))
      : undefined,
    includeInPerformance: formData.get("includeInPerformance") === "on",
    openToRepresentatives: formData.get("openToRepresentatives") === "on",
  };
}

export async function updateSportBaseAction(
  _previous: SportActionState,
  formData: FormData,
): Promise<SportActionState> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const access = await requireEventEditor(eventId);
  const parsed = sportInputSchema.safeParse(sportRaw(formData));
  if (!parsed.success)
    return {
      error: parsed.error.issues[0]?.message ?? "Kontrolli spordiala seadeid.",
    };
  const db = getDatabase();
  const [sport] = await db
    .select()
    .from(sports)
    .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
    .limit(1);
  if (!sport) return { error: "Spordiala ei leitud." };
  const [{ entryCount }] = await db
    .select({ entryCount: count() })
    .from(entries)
    .where(eq(entries.sportId, sportId));
  if (sport.settingsLocked || entryCount > 0)
    return {
      error:
        "Põhiseaded on pärast esimese osaluse loomist lukustatud. Vajadusel kustuta ala ja loo uus.",
    };

  try {
    await db.transaction(async (tx) => {
      await tx
        .update(sports)
        .set({
          name: parsed.data.name,
          normalizedName: normalizeSportName(parsed.data.name),
          form: parsed.data.form,
          sexMode: parsed.data.sexMode,
          teamMaxSize: parsed.data.teamMaxSize,
          teamMinSize: parsed.data.teamMinSize,
          pointsSegmentsCount: parsed.data.pointsSegmentsCount,
          resultType: parsed.data.resultType,
          pointsDirection: parsed.data.pointsDirection,
          combinedPrimary: parsed.data.combinedPrimary,
          timeHasSeparateStart: parsed.data.timeHasSeparateStart,
          includeInPerformance: parsed.data.includeInPerformance,
          openToRepresentatives: parsed.data.openToRepresentatives,
          updatedAt: new Date(),
        })
        .where(eq(sports.id, sportId));
      await tx.insert(auditLogs).values({
        eventId,
        actorUserId: access.user.id,
        action: "sport.settings_updated",
        entityType: "sport",
        entityId: sportId,
        previousValue: sport,
        nextValue: parsed.data,
      });
    });
  } catch {
    return { error: "Sama nimega spordiala on sellel üritusel juba olemas." };
  }
  revalidatePath(`/haldus/uritused/${eventId}/spordialad/${sportId}`);
  revalidatePath(`/haldus/uritused/${eventId}/spordialad`);
  return { success: "Põhiseaded salvestatud." };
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
    await tx
      .update(sports)
      .set({ startsAt, updatedAt: new Date() })
      .where(eq(sports.id, sportId));
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "sport.start_time_updated",
      entityType: "sport",
      entityId: sportId,
      previousValue: { startsAt: sport.startsAt },
      nextValue: { startsAt },
    });
  });
  revalidatePath(`/haldus/uritused/${eventId}/spordialad/${sportId}`);
  revalidatePath(`/haldus/uritused/${eventId}/spordialad`);
  return { success: "Algusaeg ja registreerimistähtaeg uuendatud." };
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
        ...(!event.representativeRegistrationOpen && event.status === "draft"
          ? { status: "active" as const }
          : {}),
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

export async function moveSportAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const direction = String(formData.get("direction") ?? "");
  const access = await requireEventAdmin(eventId);
  if (await eventIsFinished(eventId)) return;
  const db = getDatabase();
  const [current] = await db
    .select()
    .from(sports)
    .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
    .limit(1);
  if (!current || (direction !== "up" && direction !== "down")) return;

  const [neighbor] =
    direction === "up"
      ? await db
          .select()
          .from(sports)
          .where(
            and(
              eq(sports.eventId, eventId),
              lt(sports.displayOrder, current.displayOrder),
            ),
          )
          .orderBy(desc(sports.displayOrder))
          .limit(1)
      : await db
          .select()
          .from(sports)
          .where(
            and(
              eq(sports.eventId, eventId),
              gt(sports.displayOrder, current.displayOrder),
            ),
          )
          .orderBy(asc(sports.displayOrder))
          .limit(1);
  if (!neighbor) return;

  await db.transaction(async (tx) => {
    await tx
      .update(sports)
      .set({ displayOrder: -1 })
      .where(eq(sports.id, current.id));
    await tx
      .update(sports)
      .set({ displayOrder: current.displayOrder })
      .where(eq(sports.id, neighbor.id));
    await tx
      .update(sports)
      .set({ displayOrder: neighbor.displayOrder })
      .where(eq(sports.id, current.id));
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "sport.reordered",
      entityType: "sport",
      entityId: sportId,
      previousValue: { displayOrder: current.displayOrder },
      nextValue: { displayOrder: neighbor.displayOrder },
    });
  });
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
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "sport.deleted",
      entityType: "sport",
      entityId: sport.id,
      previousValue: { name: sport.name, settings: sport },
    });
    await tx.delete(sports).where(eq(sports.id, sport.id));
    const remaining = await tx
      .select({ id: sports.id, displayOrder: sports.displayOrder })
      .from(sports)
      .where(eq(sports.eventId, eventId))
      .orderBy(asc(sports.displayOrder));
    for (let index = 0; index < remaining.length; index += 1)
      await tx
        .update(sports)
        .set({ displayOrder: index + 1 })
        .where(eq(sports.id, remaining[index].id));
  });
  redirect(`/haldus/uritused/${eventId}/spordialad`);
}
