import {
  getEventLodgingInventory,
  isEventLodgingEnabled,
} from "@/lodging/service";
import { eq } from "drizzle-orm";
import { requireEventAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  events,
  lodgingBookings,
  lodgingGuests,
  lodgingRoomDetails,
  lodgingSchools,
} from "@/db/schema";
import { createLodgingXlsx } from "@/exports/lodging-export";
import { ensureEventLodging } from "@/lodging/service";
import { bookingOwnerLabel } from "@/lodging/booking-owner";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params;
  const access = await requireEventAccess(eventId);
  if (access.role !== "admin" && access.role !== "director")
    return new Response("Sul puudub majutusnimekirja eksportimise õigus.", {
      status: 403,
    });
  if (!(await isEventLodgingEnabled(eventId)))
    return new Response("Üritusel ei pakuta majutust.", { status: 403 });
  await ensureEventLodging(eventId);
  const db = getDatabase();
  const inventory = await getEventLodgingInventory(eventId);
  const [[event], units, rooms, bookings, schools, details, guests] =
    await Promise.all([
      db
        .select({ name: events.name })
        .from(events)
        .where(eq(events.id, eventId))
        .limit(1),
      Promise.resolve(inventory.units),
      Promise.resolve(inventory.rooms),
      db
        .select()
        .from(lodgingBookings)
        .where(eq(lodgingBookings.eventId, eventId)),
      db
        .select()
        .from(lodgingSchools)
        .where(eq(lodgingSchools.eventId, eventId)),
      db
        .select()
        .from(lodgingRoomDetails)
        .where(eq(lodgingRoomDetails.eventId, eventId)),
      db.select().from(lodgingGuests).where(eq(lodgingGuests.eventId, eventId)),
    ]);
  if (!event) return new Response("Üritust ei leitud.", { status: 404 });
  const schoolMap = new Map(schools.map((school) => [school.id, school.name]));
  const detailsMap = new Map(details.map((row) => [row.roomId, row]));
  const guestMap = new Map<string, Record<number, string>>();
  for (const guest of guests) {
    const values = guestMap.get(guest.roomId) ?? {};
    values[guest.slotNumber] = guest.fullName;
    guestMap.set(guest.roomId, values);
  }
  const unitMap = new Map(units.map((unit) => [unit.id, unit]));
  const exportRooms = rooms
    .map((room) => {
      const unit = unitMap.get(room.unitId)!;
      const booking = bookings.find(
        (row) =>
          row.roomId === room.id || (!row.roomId && row.unitId === room.unitId),
      );
      const detail = detailsMap.get(room.id);
      return {
        category: unit.kind,
        unitName: unit.name,
        roomNumber: room.roomNumber,
        largeRoomNote: room.largeRoomNote,
        schoolName: bookingOwnerLabel(booking, schoolMap),
        period: booking?.wantsThursday
          ? "Neljapäev–pühapäev"
          : "Reede–pühapäev",
        info: detail?.info ?? "",
        capacity: room.capacity,
        extraBed: detail?.extraBed ?? false,
        guests: guestMap.get(room.id) ?? {},
        birthDates: Object.fromEntries(
          guests
            .filter((guest) => guest.roomId === room.id)
            .map((guest) => [guest.slotNumber, guest.birthDate ?? ""]),
        ),
      };
    })
    .sort((a, b) => {
      const unitOrder =
        units.findIndex((unit) => unit.name === a.unitName) -
        units.findIndex((unit) => unit.name === b.unitName);
      return unitOrder || Number(a.roomNumber) - Number(b.roomNumber);
    });
  const data = await createLodgingXlsx({
    eventName: event.name,
    rooms: exportRooms,
  });
  return new Response(data, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": "attachment; filename=majutus.xlsx",
    },
  });
}
