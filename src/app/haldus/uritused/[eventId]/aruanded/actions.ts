"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireEventEditor } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { auditLogs, events, publications } from "@/db/schema";

export async function toggleReportPublicationAction(
  formData: FormData,
): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  const kind = String(formData.get("kind") ?? "");
  if (kind !== "performance" && kind !== "activity") return;
  const access = await requireEventEditor(eventId);
  const db = getDatabase();
  const [[event], [existing]] = await Promise.all([
    db
      .select({ status: events.status })
      .from(events)
      .where(eq(events.id, eventId))
      .limit(1),
    db
      .select()
      .from(publications)
      .where(
        and(
          eq(publications.eventId, eventId),
          eq(publications.kind, kind),
          isNull(publications.sportId),
        ),
      )
      .limit(1),
  ]);
  if (!event) return;
  const nextState =
    existing?.state && existing.state !== "hidden"
      ? "hidden"
      : event.status === "finished"
        ? "final"
        : "preliminary";
  await db.transaction(async (tx) => {
    if (existing)
      await tx
        .update(publications)
        .set({
          state: nextState,
          publishedAt: nextState === "hidden" ? null : new Date(),
          publishedByUserId: nextState === "hidden" ? null : access.user.id,
          version: sql`${publications.version} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(publications.id, existing.id));
    else
      await tx.insert(publications).values({
        eventId,
        kind,
        state: nextState,
        publishedAt: new Date(),
        publishedByUserId: access.user.id,
      });
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action:
        nextState === "hidden" ? `${kind}.unpublished` : `${kind}.published`,
      entityType: "publication",
      entityId: kind,
    });
  });
  revalidatePath(`/haldus/uritused/${eventId}/aruanded`);
  revalidatePath(`/v`);
}
