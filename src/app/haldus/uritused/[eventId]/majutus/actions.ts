"use server";

import { validGuestBirthDate } from "@/lodging/guest";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  requireEventRegistrationEditor,
  requireEventAdmin,
} from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  events,
  lodgingBookings,
  lodgingEventPrices,
  lodgingGuests,
  lodgingRepresentativeAssignments,
  lodgingRoomDetails,
  lodgingRooms,
  lodgingUnits,
  lodgingSchools,
  lodgingSettings,
} from "@/db/schema";
import { ensureEventLodging, isEventLodgingEnabled } from "@/lodging/service";
import { bookingOwnerUpdate } from "@/lodging/booking-owner";

function lodgingPath(eventId: string) {
  return `/haldus/uritused/${eventId}/majutus`;
}

function parseEuroCents(value: FormDataEntryValue | null) {
  const normalized = String(value ?? "")
    .trim()
    .replace(",", ".");
  if (!normalized) return null;
  const amount = Number(normalized);
  return Number.isFinite(amount) && amount >= 0
    ? Math.round(amount * 100)
    : null;
}

export async function setLodgingOpenAction(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  const open = formData.get("open") === "true";
  await requireEventAdmin(eventId);
  if (!(await isEventLodgingEnabled(eventId))) return;
  await ensureEventLodging(eventId);
  await getDatabase()
    .update(lodgingSettings)
    .set({ representativeOpen: open, updatedAt: new Date() })
    .where(eq(lodgingSettings.eventId, eventId));
  revalidatePath(lodgingPath(eventId));
}

export async function setLodgingDeadlineAction(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  await requireEventAdmin(eventId);
  const clearDeadline = formData.get("clearDeadline") === "true";
  const localDeadline = formData.get("deadlineLocal");
  const [date, time] =
    typeof localDeadline === "string" && localDeadline[10] === "T"
      ? [localDeadline.slice(0, 10), localDeadline.slice(11)]
      : [formData.get("deadline"), formData.get("deadlineTime")];
  const deadline = z.iso.date().safeParse(date);
  const deadlineTime = z.iso.time({ precision: -1 }).safeParse(time);
  if (!clearDeadline && (!deadline.success || !deadlineTime.success)) return;
  if (!(await isEventLodgingEnabled(eventId))) return;
  await ensureEventLodging(eventId);
  await getDatabase()
    .update(lodgingSettings)
    .set({
      representativeDeadline: clearDeadline ? null : deadline.data,
      representativeDeadlineTime: clearDeadline ? null : deadlineTime.data,
      updatedAt: new Date(),
    })
    .where(eq(lodgingSettings.eventId, eventId));
  revalidatePath(lodgingPath(eventId));
  revalidatePath(`/haldus/uritused/${eventId}`);
}

export async function updateLodgingPricesAction(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  await requireEventAdmin(eventId);
  if (!(await isEventLodgingEnabled(eventId))) return;
  await ensureEventLodging(eventId);
  const db = getDatabase();
  const rows = await db
    .select({ priceGroup: lodgingEventPrices.priceGroup })
    .from(lodgingEventPrices)
    .where(eq(lodgingEventPrices.eventId, eventId));
  await db.transaction(async (tx) => {
    for (const row of rows) {
      const priceCents = parseEuroCents(formData.get(row.priceGroup));
      if (priceCents === null) continue;
      await tx
        .update(lodgingEventPrices)
        .set({ priceCents, updatedAt: new Date() })
        .where(
          and(
            eq(lodgingEventPrices.eventId, eventId),
            eq(lodgingEventPrices.priceGroup, row.priceGroup),
          ),
        );
    }
  });
  revalidatePath(lodgingPath(eventId));
}

export type LodgingBookingState = { error?: string; success?: string };

export async function updateLodgingBookingAction(
  _previous: LodgingBookingState,
  formData: FormData,
): Promise<LodgingBookingState> {
  const eventId = String(formData.get("eventId") ?? "");
  const bookingId = String(formData.get("bookingId") ?? "");
  const schoolId = String(formData.get("lodgingSchoolId") ?? "");
  const specialRecipient = schoolId === "organizer" || schoolId === "sponsor";
  await requireEventAdmin(eventId);
  if (!(await isEventLodgingEnabled(eventId)))
    return { error: "Üritusel ei pakuta majutust." };
  const db = getDatabase();
  const [booking] = await db
    .select({ id: lodgingBookings.id })
    .from(lodgingBookings)
    .where(
      and(
        eq(lodgingBookings.id, bookingId),
        eq(lodgingBookings.eventId, eventId),
      ),
    )
    .limit(1);
  if (!booking) return { error: "Majutuskohta ei leitud." };
  if (schoolId && !specialRecipient) {
    const [school] = await db
      .select({ id: lodgingSchools.id })
      .from(lodgingSchools)
      .where(
        and(
          eq(lodgingSchools.id, schoolId),
          eq(lodgingSchools.eventId, eventId),
        ),
      )
      .limit(1);
    if (!school) return { error: "Valitud kõrgkooli ei leitud." };
  }
  await db
    .update(lodgingBookings)
    .set({
      ...bookingOwnerUpdate(schoolId),
      updatedAt: new Date(),
    })
    .where(eq(lodgingBookings.id, bookingId));
  revalidatePath(lodgingPath(eventId));
  return { success: "Salvestatud." };
}

export async function setRoomExtraBedAction(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  const roomId = String(formData.get("roomId") ?? "");
  const extraBed = formData.get("extraBed") === "on";
  await requireEventAdmin(eventId);
  if (!(await isEventLodgingEnabled(eventId))) return;
  const [allowedRoom] = await getDatabase()
    .select({ id: lodgingRooms.id })
    .from(lodgingRooms)
    .innerJoin(lodgingUnits, eq(lodgingUnits.id, lodgingRooms.unitId))
    .innerJoin(events, eq(events.lodgingCatalogId, lodgingUnits.catalogId))
    .where(and(eq(events.id, eventId), eq(lodgingRooms.id, roomId)))
    .limit(1);
  if (!allowedRoom) return;
  await getDatabase()
    .insert(lodgingRoomDetails)
    .values({ eventId, roomId, extraBed })
    .onConflictDoUpdate({
      target: [lodgingRoomDetails.eventId, lodgingRoomDetails.roomId],
      set: { extraBed, updatedAt: new Date() },
    });
  if (!extraBed) {
    const [room] = await getDatabase()
      .select({ capacity: lodgingRooms.capacity })
      .from(lodgingRooms)
      .where(eq(lodgingRooms.id, roomId))
      .limit(1);
    if (room)
      await getDatabase()
        .delete(lodgingGuests)
        .where(
          and(
            eq(lodgingGuests.eventId, eventId),
            eq(lodgingGuests.roomId, roomId),
            eq(lodgingGuests.slotNumber, room.capacity + 1),
          ),
        );
  }
  revalidatePath(lodgingPath(eventId));
}

export type LodgingRoomState = { error?: string; success?: string };

export async function saveLodgingRoomAction(
  _previous: LodgingRoomState,
  formData: FormData,
): Promise<LodgingRoomState> {
  const eventId = String(formData.get("eventId") ?? "");
  const roomId = String(formData.get("roomId") ?? "");
  const bookingId = String(formData.get("bookingId") ?? "");
  const access = await requireEventRegistrationEditor(eventId);
  if (!(await isEventLodgingEnabled(eventId)))
    return { error: "Üritusel ei pakuta majutust." };
  const db = getDatabase();
  const [[event], [settings], [room], [booking]] = await Promise.all([
    db
      .select({ status: events.status, catalogId: events.lodgingCatalogId })
      .from(events)
      .where(eq(events.id, eventId))
      .limit(1),
    db
      .select({ representativeOpen: lodgingSettings.representativeOpen })
      .from(lodgingSettings)
      .where(eq(lodgingSettings.eventId, eventId))
      .limit(1),
    db
      .select({
        id: lodgingRooms.id,
        capacity: lodgingRooms.capacity,
        unitId: lodgingRooms.unitId,
        catalogId: lodgingUnits.catalogId,
      })
      .from(lodgingRooms)
      .innerJoin(lodgingUnits, eq(lodgingUnits.id, lodgingRooms.unitId))
      .where(eq(lodgingRooms.id, roomId))
      .limit(1),
    db
      .select({
        id: lodgingBookings.id,
        schoolId: lodgingBookings.lodgingSchoolId,
        unitId: lodgingBookings.unitId,
        roomId: lodgingBookings.roomId,
      })
      .from(lodgingBookings)
      .where(
        and(
          eq(lodgingBookings.id, bookingId),
          eq(lodgingBookings.eventId, eventId),
        ),
      )
      .limit(1),
  ]);
  if (!event || !room || !booking) return { error: "Majutustuba ei leitud." };
  if (
    room.catalogId !== event.catalogId ||
    room.unitId !== booking.unitId ||
    (booking.roomId && booking.roomId !== room.id)
  )
    return { error: "Tuba ei kuulu sellele majutusmäärangule." };
  if (event.status === "finished") return { error: "Üritus on lõpetatud." };
  if (access.role === "entrant")
    return { error: "Sisestajal on ainult vaatamisõigus." };
  if (access.role === "representative") {
    if (!settings?.representativeOpen)
      return { error: "Majutusandmete sisestamine on suletud." };
    const [assignment] = await db
      .select({ schoolId: lodgingRepresentativeAssignments.lodgingSchoolId })
      .from(lodgingRepresentativeAssignments)
      .where(
        and(
          eq(lodgingRepresentativeAssignments.eventId, eventId),
          eq(lodgingRepresentativeAssignments.userId, access.user.id),
        ),
      )
      .limit(1);
    if (!assignment || assignment.schoolId !== booking.schoolId)
      return { error: "Saad muuta ainult oma kõrgkoolile määratud tube." };
  }

  const [details] = await db
    .select({ extraBed: lodgingRoomDetails.extraBed })
    .from(lodgingRoomDetails)
    .where(
      and(
        eq(lodgingRoomDetails.eventId, eventId),
        eq(lodgingRoomDetails.roomId, roomId),
      ),
    )
    .limit(1);
  const maxSlots = room.capacity + (details?.extraBed ? 1 : 0);
  const guestRows = Array.from({ length: maxSlots }, (_, index) => ({
    slotNumber: index + 1,
    fullName: String(formData.get(`guest_${index + 1}`) ?? "").trim(),
    birthDate:
      String(formData.get(`birthDate_${index + 1}`) ?? "").trim() || null,
  }));
  const invalidGuest = guestRows.find(
    (guest) => guest.birthDate && !validGuestBirthDate(guest.birthDate),
  );
  if (invalidGuest)
    return {
      error: `Ööbija ${invalidGuest.slotNumber}: sisesta korrektne sünniaeg alates 1950. aastast kuni tänaseni.`,
    };
  const info = String(formData.get("info") ?? "").trim();
  const wantsThursday = formData.get("wantsThursday") === "on";
  await db.transaction(async (tx) => {
    await tx
      .delete(lodgingGuests)
      .where(
        and(
          eq(lodgingGuests.eventId, eventId),
          eq(lodgingGuests.roomId, roomId),
        ),
      );
    const filledGuests = guestRows.filter(
      (guest) => guest.fullName || guest.birthDate,
    );
    if (filledGuests.length)
      await tx.insert(lodgingGuests).values(
        filledGuests.map((guest) => ({
          eventId,
          roomId,
          slotNumber: guest.slotNumber,
          fullName: guest.fullName,
          birthDate: guest.birthDate,
          updatedByUserId: access.user.id,
        })),
      );
    await tx
      .insert(lodgingRoomDetails)
      .values({ eventId, roomId, info })
      .onConflictDoUpdate({
        target: [lodgingRoomDetails.eventId, lodgingRoomDetails.roomId],
        set: { info, updatedAt: new Date() },
      });
    await tx
      .update(lodgingBookings)
      .set({ wantsThursday, updatedAt: new Date() })
      .where(eq(lodgingBookings.id, bookingId));
  });
  revalidatePath(lodgingPath(eventId));
  return { success: "Salvestatud." };
}
