"use server";

import { and, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEventAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  auditLogs,
  entries,
  events,
  participants,
  sports,
  lodgingCatalogs,
  lodgingBookings,
  lodgingGuests,
  lodgingSettings,
} from "@/db/schema";
import { parseEstonianDateTimeLocal } from "@/domain/datetime";
import { eventInputSchema } from "@/domain/event";

export type EventSettingsState = { error?: string; success?: string };

export async function updateActivityMinimumAction(
  _previous: EventSettingsState,
  formData: FormData,
): Promise<EventSettingsState> {
  const eventId = String(formData.get("eventId") ?? "");
  const access = await requireEventAdmin(eventId);
  const raw = String(formData.get("minimumParticipants") ?? "").trim();
  if (!/^\d+$/.test(raw) || Number(raw) > 100000)
    return {
      error: "Osalejate alampiir peab olema täisarv vahemikus 0–100 000.",
    };
  const minimum = Number(raw);
  const db = getDatabase();
  const [event] = await db
    .select({
      status: events.status,
      publicSlug: events.publicSlug,
      activityMinimumParticipants: events.activityMinimumParticipants,
    })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event) return { error: "Üritust ei leitud." };
  if (event.status === "finished")
    return {
      error: "Lõpetatud ürituse aktiivsusarvestuse alampiiri ei saa muuta.",
    };
  await db.transaction(async (tx) => {
    await tx
      .update(events)
      .set({ activityMinimumParticipants: minimum, updatedAt: new Date() })
      .where(eq(events.id, eventId));
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "event.activity_minimum_updated",
      entityType: "event",
      entityId: eventId,
      previousValue: {
        activityMinimumParticipants: event.activityMinimumParticipants,
      },
      nextValue: { activityMinimumParticipants: minimum },
    });
  });
  revalidatePath(`/haldus/uritused/${eventId}/seaded`);
  revalidatePath(`/haldus/uritused/${eventId}/aruanded`);
  revalidatePath(`/v/${event.publicSlug}/aktiivsus`);
  return { success: "Aktiivsusarvestuse osalejate alampiir salvestatud." };
}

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

  const lodgingEnabled = formData.get("lodgingCatalogId") !== "none";
  const lodgingCatalogId = lodgingEnabled
    ? String(formData.get("lodgingCatalogId") ?? "")
    : existing.lodgingCatalogId;
  if (!/^[0-9a-f-]{36}$/i.test(lodgingCatalogId))
    return { error: "Vali majutuse alusnimekiri." };
  const [catalog] = await db
    .select({ id: lodgingCatalogs.id })
    .from(lodgingCatalogs)
    .where(eq(lodgingCatalogs.id, lodgingCatalogId))
    .limit(1);
  if (!catalog) return { error: "Majutuse alusnimekirja ei leitud." };
  if (
    lodgingEnabled !== existing.lodgingEnabled ||
    lodgingCatalogId !== existing.lodgingCatalogId
  ) {
    const [guest] = await db
      .select({ roomId: lodgingGuests.roomId })
      .from(lodgingGuests)
      .where(eq(lodgingGuests.eventId, eventId))
      .limit(1);
    if (guest && formData.get("confirmLodgingChange") !== "on")
      return {
        error:
          "Inimesi on juba tubadesse määratud. Kinnita majutuse seade muutmine.",
      };
  }
  if (lodgingCatalogId !== existing.lodgingCatalogId) {
    const [booking] = await db
      .select({ id: lodgingBookings.id })
      .from(lodgingBookings)
      .where(eq(lodgingBookings.eventId, eventId))
      .limit(1);
    if (booking)
      return {
        error:
          "Üritusele on juba loodud majutuskohad. Vali senine alusnimekiri või lülita majutus välja.",
      };
  }

  const parsed = eventInputSchema.safeParse({
    individualActivityTopEnabled:
      formData.get("individualActivityTopEnabled") === "on",
    individualPodiumTopEnabled:
      formData.get("individualPodiumTopEnabled") === "on",
    activityCoefficient: Number(formData.get("activityCoefficient") ?? 24),
    activityMinimumParticipants: Number(
      formData.get("activityMinimumParticipants") ?? 0,
    ),
    allowValuableParticipant: formData.get("allowValuableParticipant") === "on",
    name: String(formData.get("name") ?? ""),
    publicSlug: String(formData.get("publicSlug") ?? ""),
    description: String(formData.get("description") ?? "") || undefined,
    location: String(formData.get("location") ?? "") || undefined,
    themeColor: String(formData.get("themeColor") ?? existing.themeColor),
    startsAt: parseEstonianDateTimeLocal(
      String(formData.get("startsAt") ?? ""),
    ),
    endsAt: parseEstonianDateTimeLocal(String(formData.get("endsAt") ?? "")),
  });
  if (!parsed.success)
    return {
      error: parsed.error.issues[0]?.message ?? "Kontrolli sisestatud andmeid.",
    };
  const eventSports = await db
    .select({ name: sports.name, startsAt: sports.startsAt })
    .from(sports)
    .where(eq(sports.eventId, eventId));
  const outside = eventSports.filter(
    (sport) =>
      sport.startsAt < parsed.data.startsAt ||
      sport.startsAt > parsed.data.endsAt,
  );
  if (outside.length)
    return {
      error:
        "Ajaraami ei saa muuta: sellest jääksid välja spordialad " +
        outside.map((sport) => sport.name).join(", ") +
        ".",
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
        lodgingEnabled,
        lodgingCatalogId,
        description: parsed.data.description ?? null,
        location: parsed.data.location ?? null,
        logoPath,
        updatedAt: new Date(),
      })
      .where(eq(events.id, eventId));
    if (!lodgingEnabled)
      await tx
        .update(lodgingSettings)
        .set({
          representativeOpen: false,
          updatedAt: new Date(),
        })
        .where(eq(lodgingSettings.eventId, eventId));
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "event.updated",
      entityType: "event",
      entityId: eventId,
      previousValue: {
        lodgingEnabled: existing.lodgingEnabled,
        lodgingCatalogId: existing.lodgingCatalogId,
        name: existing.name,
        publicSlug: existing.publicSlug,
        description: existing.description,
        location: existing.location,
        startsAt: existing.startsAt,
        endsAt: existing.endsAt,
        logoChanged: false,
        themeColor: existing.themeColor,
      },
      nextValue: {
        ...parsed.data,
        lodgingEnabled,
        lodgingCatalogId,
        logoChanged: logoPath !== existing.logoPath,
      },
    });
  });
  revalidatePath(`/haldus/uritused/${eventId}`);
  revalidatePath(`/haldus/uritused/${eventId}`, "layout");
  revalidatePath(`/haldus/uritused/${eventId}/seaded`);
  revalidatePath(`/v/${existing.publicSlug}`);
  revalidatePath(`/v/${existing.publicSlug}`, "layout");
  revalidatePath(`/v/${parsed.data.publicSlug}`);
  revalidatePath(`/v/${parsed.data.publicSlug}`, "layout");
  return { success: "Ürituse üldandmed salvestatud." };
}

export async function deleteEventAction(
  _previous: EventSettingsState,
  formData: FormData,
): Promise<EventSettingsState> {
  const eventId = String(formData.get("eventId") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  await requireEventAdmin(eventId);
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
    // Registrations and participants restrict deleting their institutions.
    // Remove them before the event cascades to institutions and sports.
    await tx
      .delete(entries)
      .where(
        inArray(
          entries.sportId,
          tx
            .select({ id: sports.id })
            .from(sports)
            .where(eq(sports.eventId, eventId)),
        ),
      );
    await tx.delete(participants).where(eq(participants.eventId, eventId));
    await tx.delete(auditLogs).where(eq(auditLogs.eventId, eventId));
    await tx.delete(events).where(eq(events.id, eventId));
  });
  redirect("/haldus");
}
