"use server";

import { auditLogs, eventUsers, events } from "@/db/schema";
import { getDatabase } from "@/db/client";
import { requireSystemAdmin } from "@/auth/session";
import { eventInputSchema } from "@/domain/event";
import { redirect } from "next/navigation";

export type CreateEventState = { error?: string; fields?: Record<string, string> };

export async function createEventAction(_previous: CreateEventState, formData: FormData): Promise<CreateEventState> {
  const user = await requireSystemAdmin();
  const raw = {
    name: String(formData.get("name") ?? ""),
    publicSlug: String(formData.get("publicSlug") ?? ""),
    description: String(formData.get("description") ?? "") || undefined,
    location: String(formData.get("location") ?? "") || undefined,
    startsAt: String(formData.get("startsAt") ?? ""),
    endsAt: String(formData.get("endsAt") ?? ""),
  };
  const parsed = eventInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Kontrolli sisestatud andmeid.",
      fields: Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, value ?? ""])),
    };
  }

  const db = getDatabase();
  const eventId = await db.transaction(async (tx) => {
    const [event] = await tx
      .insert(events)
      .values({
        name: parsed.data.name,
        publicSlug: parsed.data.publicSlug,
        description: parsed.data.description,
        location: parsed.data.location,
        startsAt: parsed.data.startsAt,
        endsAt: parsed.data.endsAt,
      })
      .returning({ id: events.id });
    await tx.insert(eventUsers).values({ eventId: event.id, userId: user.id, role: "admin" });
    await tx.insert(auditLogs).values({
      eventId: event.id,
      actorUserId: user.id,
      action: "event.created",
      entityType: "event",
      entityId: event.id,
      nextValue: { name: parsed.data.name, publicSlug: parsed.data.publicSlug },
    });
    return event.id;
  });

  redirect(`/haldus/uritused/${eventId}`);
}
