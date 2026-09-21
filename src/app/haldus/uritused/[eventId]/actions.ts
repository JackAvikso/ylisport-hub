"use server";

import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireEventAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { auditLogs, events, publications, sports } from "@/db/schema";

export type EventStatusState = { error?: string; success?: string };

export async function finishEventAction(
  _previous: EventStatusState,
  formData: FormData,
): Promise<EventStatusState> {
  const eventId = String(formData.get("eventId") ?? "");
  const access = await requireEventAdmin(eventId);
  const db = getDatabase();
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
  await db.transaction(async (tx) => {
    await tx
      .update(events)
      .set({
        status: "finished",
        representativeRegistrationOpen: false,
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
  return { success: "Üritus on lõpetatud ja tervikuna lukustatud." };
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
  return { success: "Üritus on uuesti avatud." };
}
