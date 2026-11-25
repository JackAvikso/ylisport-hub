"use server";

import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireEventAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  auditLogs,
  events,
  institutionMvpSelections,
  publications,
  representativeAssignments,
  sports,
} from "@/db/schema";

export type EventStatusState = { error?: string; success?: string };

export async function openEventAction(
  _previous: EventStatusState,
  formData: FormData,
): Promise<EventStatusState> {
  const eventId = String(formData.get("eventId") ?? "");
  const access = await requireEventAdmin(eventId);
  const db = getDatabase();
  const [opened] = await db.transaction(async (tx) => {
    const updated = await tx
      .update(events)
      .set({ status: "active", updatedAt: new Date() })
      .where(and(eq(events.id, eventId), eq(events.status, "draft")))
      .returning({ publicSlug: events.publicSlug });
    if (updated[0]) {
      await tx.insert(auditLogs).values({
        eventId,
        actorUserId: access.user.id,
        action: "event.opened",
        entityType: "event",
        entityId: eventId,
      });
    }
    return updated;
  });
  if (!opened) return { error: "Üritus ei ole enam ettevalmistamisel." };
  revalidatePath(`/haldus`);
  revalidatePath(`/haldus/uritused/${eventId}`);
  revalidatePath(`/haldus/uritused/${eventId}/seaded`);
  revalidatePath(`/v/${opened.publicSlug}`, "layout");
  revalidatePath(`/tulemused`);
  return { success: "Üritus on avatud." };
}

export async function finishEventAction(
  _previous: EventStatusState,
  formData: FormData,
): Promise<EventStatusState> {
  const eventId = String(formData.get("eventId") ?? "");
  const access = await requireEventAdmin(eventId);
  const db = getDatabase();
  const [event] = await db
    .select({
      status: events.status,
      allowValuableParticipant: events.allowValuableParticipant,
    })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (event?.status !== "active")
    return { error: "Lõpetada saab ainult avatud ürituse." };
  const unfinished = await db
    .select({ name: sports.name })
    .from(sports)
    .where(
      and(eq(sports.eventId, eventId), ne(sports.resultLifecycle, "final")),
    );
  if (unfinished.length > 0)
    return {
      error: `Üritust ei saa lõpetada. Lõplikuks kinnitamata alasid: ${unfinished
        .slice(0, 5)
        .map((sport) => sport.name)
        .join(", ")}${unfinished.length > 5 ? "…" : ""}.`,
    };
  const [assignedSchools, selections] = await Promise.all([
    db
      .selectDistinct({
        institutionId: representativeAssignments.institutionId,
      })
      .from(representativeAssignments)
      .where(eq(representativeAssignments.eventId, eventId)),
    db
      .select({ institutionId: institutionMvpSelections.institutionId })
      .from(institutionMvpSelections)
      .where(eq(institutionMvpSelections.eventId, eventId)),
  ]);
  const selectedSchools = new Set(selections.map((row) => row.institutionId));
  const missingMvpCount = !event.allowValuableParticipant
    ? 0
    : assignedSchools.filter((row) => !selectedSchools.has(row.institutionId))
        .length;
  await db.transaction(async (tx) => {
    await tx
      .update(events)
      .set({
        status: "finished",
        representativeRegistrationOpen: false,
        representativeAwardsLockedAt: sql`coalesce(${events.representativeAwardsLockedAt}, now())`,
        updatedAt: new Date(),
      })
      .where(eq(events.id, eventId));
    await tx
      .update(publications)
      .set({
        state: "final",
        version: sql`${publications.version} + 1`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(publications.eventId, eventId),
          ne(publications.state, "hidden"),
          ne(publications.kind, "sport"),
        ),
      );
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "event.finished",
      entityType: "event",
      entityId: eventId,
    });
  });
  revalidatePath(`/haldus/uritused/${eventId}`);
  revalidatePath(`/haldus/uritused/${eventId}/seaded`);
  revalidatePath(`/v`);
  return {
    success: `Üritus on lõpetatud ja tervikuna lukustatud.${
      missingMvpCount > 0
        ? ` Väärtuslikem osaleja jäi valimata ${missingMvpCount} kõrgkoolil.`
        : ""
    }`,
  };
}

export async function reopenEventAction(
  _previous: EventStatusState,
  formData: FormData,
): Promise<EventStatusState> {
  const eventId = String(formData.get("eventId") ?? "");
  const access = await requireEventAdmin(eventId);
  const db = getDatabase();
  await db.transaction(async (tx) => {
    await tx
      .update(events)
      .set({ status: "active", updatedAt: new Date() })
      .where(eq(events.id, eventId));
    await tx
      .update(publications)
      .set({
        state: "preliminary",
        version: sql`${publications.version} + 1`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(publications.eventId, eventId),
          eq(publications.state, "final"),
          ne(publications.kind, "sport"),
        ),
      );
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "event.reopened",
      entityType: "event",
      entityId: eventId,
    });
  });
  revalidatePath(`/haldus/uritused/${eventId}`);
  revalidatePath(`/haldus/uritused/${eventId}/seaded`);
  return { success: "Üritus on uuesti avatud." };
}
