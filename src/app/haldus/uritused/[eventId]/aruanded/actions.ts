"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEventEditor } from "@/auth/session";
import { can } from "@/auth/permissions";
import { getDatabase } from "@/db/client";
import { auditLogs, events, publications } from "@/db/schema";

export async function setReportPublicationAction(
  eventId: string,
  kind: "performance" | "activity",
  visible: boolean,
): Promise<boolean> {
  if (
    (kind !== "performance" && kind !== "activity") ||
    typeof visible !== "boolean"
  )
    return false;
  const access = await requireEventEditor(eventId);
  if (!can(access.role, "report:publish"))
    redirect(`/haldus/uritused/${eventId}?error=forbidden`);
  const db = getDatabase();
  const [event] = await db
    .select({ status: events.status, publicSlug: events.publicSlug })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event) return false;
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${`publication:report:${eventId}:${kind}`}))`,
    );
    const [existing] = await tx
      .select()
      .from(publications)
      .where(
        and(
          eq(publications.eventId, eventId),
          eq(publications.kind, kind),
          isNull(publications.sportId),
        ),
      )
      .limit(1);
    const currentlyVisible = Boolean(existing && existing.state !== "hidden");
    if (visible === currentlyVisible) return;
    const nextState = !visible
      ? "hidden"
      : event.status === "finished"
        ? "final"
        : "preliminary";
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
  revalidatePath(`/v/${event.publicSlug}`);
  revalidatePath(`/v/${event.publicSlug}/paremus`);
  revalidatePath(`/v/${event.publicSlug}/aktiivsus`);
  return true;
}
