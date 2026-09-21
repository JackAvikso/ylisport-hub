"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEventAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { auditLogs, events } from "@/db/schema";
import { parseEstonianDateTimeLocal } from "@/domain/datetime";
import { eventInputSchema } from "@/domain/event";

export type EventSettingsState = { error?: string; success?: string };

export async function updateEventSettingsAction(
  _previous: EventSettingsState,
  formData: FormData,
): Promise<EventSettingsState> {
  const eventId = String(formData.get("eventId") ?? "");
  const access = await requireEventAdmin(eventId);
  const db = getDatabase();
  const [existing] = await db
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!existing) return { error: "Üritust ei leitud." };
  if (existing.status === "finished")
    return { error: "Lõpetatud ürituse üldandmeid ei saa muuta." };

  const parsed = eventInputSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    publicSlug: String(formData.get("publicSlug") ?? ""),
    description: String(formData.get("description") ?? "") || undefined,
    location: String(formData.get("location") ?? "") || undefined,
    startsAt: parseEstonianDateTimeLocal(
      String(formData.get("startsAt") ?? ""),
    ),
    endsAt: parseEstonianDateTimeLocal(String(formData.get("endsAt") ?? "")),
  });
  if (!parsed.success)
    return {
      error: parsed.error.issues[0]?.message ?? "Kontrolli sisestatud andmeid.",
    };
  const [duplicate] = await db
    .select({ id: events.id })
    .from(events)
    .where(
      and(
        eq(events.publicSlug, parsed.data.publicSlug),
        ne(events.id, eventId),
      ),
    )
    .limit(1);
  if (duplicate)
    return { error: "See avaliku aadressi lõpp on juba kasutusel." };

  let logoPath = existing.logoPath;
  if (formData.get("removeLogo") === "on") logoPath = null;
  const logo = formData.get("logo");
  if (logo instanceof File && logo.size > 0) {
    if (
      logo.size > 2 * 1024 * 1024 ||
      !["image/png", "image/jpeg"].includes(logo.type)
    )
      return {
        error: "Logo peab olema PNG- või JPG-fail suurusega kuni 2 MB.",
      };
    logoPath = `data:${logo.type};base64,${Buffer.from(await logo.arrayBuffer()).toString("base64")}`;
  }

  await db.transaction(async (tx) => {
    await tx
      .update(events)
      .set({
        ...parsed.data,
        description: parsed.data.description ?? null,
        location: parsed.data.location ?? null,
        logoPath,
        updatedAt: new Date(),
      })
      .where(eq(events.id, eventId));
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "event.updated",
      entityType: "event",
      entityId: eventId,
      previousValue: {
        name: existing.name,
        publicSlug: existing.publicSlug,
        description: existing.description,
        location: existing.location,
        startsAt: existing.startsAt,
        endsAt: existing.endsAt,
        logoChanged: false,
      },
      nextValue: {
        ...parsed.data,
        logoChanged: logoPath !== existing.logoPath,
      },
    });
  });
  revalidatePath(`/haldus/uritused/${eventId}`);
  revalidatePath(`/haldus/uritused/${eventId}/seaded`);
  revalidatePath(`/v/${existing.publicSlug}`);
  revalidatePath(`/v/${parsed.data.publicSlug}`);
  return { success: "Ürituse üldandmed salvestatud." };
}

export async function deleteEventAction(
  _previous: EventSettingsState,
  formData: FormData,
): Promise<EventSettingsState> {
  const eventId = String(formData.get("eventId") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  const access = await requireEventAdmin(eventId);
  const db = getDatabase();
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event) return { error: "Üritust ei leitud." };
  if (confirmation !== event.name)
    return {
      error: "Kinnituseks sisestatud nimi ei vasta täpselt ürituse nimele.",
    };
  await db.transaction(async (tx) => {
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "event.deleted",
      entityType: "event",
      entityId: eventId,
      previousValue: { name: event.name, publicSlug: event.publicSlug },
    });
    await tx.delete(events).where(eq(events.id, eventId));
  });
  redirect("/haldus");
}
