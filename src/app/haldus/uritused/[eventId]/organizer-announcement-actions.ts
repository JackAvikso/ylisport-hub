"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireEventAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { auditLogs, events } from "@/db/schema";

export async function saveOrganizerAnnouncement(
  eventId: string,
  formData: FormData,
) {
  const { user } = await requireEventAdmin(eventId);
  const value = formData.get("announcement");
  if (typeof value !== "string" || value.length > 2000) return;
  const publicSlug = await getDatabase().transaction(async (tx) => {
    const [event] = await tx
      .update(events)
      .set({
        organizerAnnouncement: value.trim() || null,
        updatedAt: new Date(),
      })
      .where(eq(events.id, eventId))
      .returning({ publicSlug: events.publicSlug });
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: user.id,
      action: "event.organizer_announcement_updated",
      entityType: "event",
      entityId: eventId,
    });
    return event?.publicSlug;
  });
  revalidatePath(`/haldus/uritused/${eventId}`);
  if (publicSlug) revalidatePath(`/dashboard/${publicSlug}`);
}
