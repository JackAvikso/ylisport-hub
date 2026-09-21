"use server";

import { and, asc, desc, eq, gt, lt, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEventAdmin, requireEventEditor } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { auditLogs, sports } from "@/db/schema";
import { normalizeSportName, sportInputSchema } from "@/domain/sport";

export type CreateSportState = { error?: string; fields?: Record<string, string> };

export async function createSportAction(_previous: CreateSportState, formData: FormData): Promise<CreateSportState> {
  const eventId = String(formData.get("eventId") ?? "");
  const access = await requireEventEditor(eventId);
  const raw = {
    name: String(formData.get("name") ?? ""),
    startsAt: String(formData.get("startsAt") ?? ""),
    sexMode: String(formData.get("sexMode") ?? ""),
    form: String(formData.get("form") ?? ""),
    teamMaxSize: formData.get("teamMaxSize") ? String(formData.get("teamMaxSize")) : undefined,
    resultType: String(formData.get("resultType") ?? ""),
    pointsDirection: formData.get("pointsDirection") ? String(formData.get("pointsDirection")) : undefined,
    combinedPrimary: formData.get("combinedPrimary") ? String(formData.get("combinedPrimary")) : undefined,
    timeHasSeparateStart: formData.get("timeHasSeparateStart") === "on",
    includeInPerformance: formData.get("includeInPerformance") === "on",
    openToRepresentatives: formData.get("openToRepresentatives") === "on",
  };
  const parsed = sportInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Kontrolli spordiala seadeid.",
      fields: Object.fromEntries(Object.entries(raw).flatMap(([key, value]) => (typeof value === "string" ? [[key, value]] : []))),
    };
  }

  const db = getDatabase();
  try {
    const sportId = await db.transaction(async (tx) => {
      const [{ lastOrder }] = await tx.select({ lastOrder: max(sports.displayOrder) }).from(sports).where(eq(sports.eventId, eventId));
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

export async function moveSportAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const direction = String(formData.get("direction") ?? "");
  const access = await requireEventAdmin(eventId);
  const db = getDatabase();
  const [current] = await db.select().from(sports).where(and(eq(sports.id, sportId), eq(sports.eventId, eventId))).limit(1);
  if (!current || (direction !== "up" && direction !== "down")) return;

  const [neighbor] = direction === "up"
    ? await db.select().from(sports).where(and(eq(sports.eventId, eventId), lt(sports.displayOrder, current.displayOrder))).orderBy(desc(sports.displayOrder)).limit(1)
    : await db.select().from(sports).where(and(eq(sports.eventId, eventId), gt(sports.displayOrder, current.displayOrder))).orderBy(asc(sports.displayOrder)).limit(1);
  if (!neighbor) return;

  await db.transaction(async (tx) => {
    await tx.update(sports).set({ displayOrder: -1 }).where(eq(sports.id, current.id));
    await tx.update(sports).set({ displayOrder: current.displayOrder }).where(eq(sports.id, neighbor.id));
    await tx.update(sports).set({ displayOrder: neighbor.displayOrder }).where(eq(sports.id, current.id));
    await tx.insert(auditLogs).values({ eventId, actorUserId: access.user.id, action: "sport.reordered", entityType: "sport", entityId: sportId, previousValue: { displayOrder: current.displayOrder }, nextValue: { displayOrder: neighbor.displayOrder } });
  });
  revalidatePath(`/haldus/uritused/${eventId}/spordialad`);
}

export async function deleteSportAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  const sportId = String(formData.get("sportId") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  const access = await requireEventAdmin(eventId);
  const db = getDatabase();
  const [sport] = await db.select().from(sports).where(and(eq(sports.id, sportId), eq(sports.eventId, eventId))).limit(1);
  if (!sport || confirmation !== sport.name) return;

  await db.transaction(async (tx) => {
    await tx.insert(auditLogs).values({ eventId, actorUserId: access.user.id, action: "sport.deleted", entityType: "sport", entityId: sport.id, previousValue: { name: sport.name, settings: sport } });
    await tx.delete(sports).where(eq(sports.id, sport.id));
    const remaining = await tx.select({ id: sports.id, displayOrder: sports.displayOrder }).from(sports).where(eq(sports.eventId, eventId)).orderBy(asc(sports.displayOrder));
    for (let index = 0; index < remaining.length; index += 1) await tx.update(sports).set({ displayOrder: index + 1 }).where(eq(sports.id, remaining[index].id));
  });
  redirect(`/haldus/uritused/${eventId}/spordialad`);
}

