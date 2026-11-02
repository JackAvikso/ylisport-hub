import { displayBirthDate } from "@/lodging/guest";
import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDatabase } from "@/db/client";
import {
  events,
  lodgingBookings,
  lodgingGuests,
  lodgingRoomDetails,
  lodgingRooms,
  lodgingSchools,
  lodgingSettings,
  lodgingUnits,
} from "@/db/schema";
import { bookingOwnerLabel } from "@/lodging/booking-owner";
import { lodgingRoomName } from "@/lodging/room-name";

export default async function SharedLodgingPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const db = getDatabase();
  const [link] = await db
    .select({
      eventId: lodgingSettings.eventId,
      eventName: events.name,
      themeColor: events.themeColor,
      endsAt: events.endsAt,
    })
    .from(lodgingSettings)
    .innerJoin(events, eq(events.id, lodgingSettings.eventId))
    .where(eq(lodgingSettings.shareToken, token))
    .limit(1);
  if (!link || (link.endsAt && link.endsAt <= new Date())) notFound();
  const [units, rooms, bookings, schools, details, guests] = await Promise.all([
    db
      .select()
      .from(lodgingUnits)
      .where(eq(lodgingUnits.active, true))
      .orderBy(asc(lodgingUnits.displayOrder)),
    db.select().from(lodgingRooms).where(eq(lodgingRooms.active, true)),
    db
      .select()
      .from(lodgingBookings)
      .where(eq(lodgingBookings.eventId, link.eventId)),
    db
      .select()
      .from(lodgingSchools)
      .where(eq(lodgingSchools.eventId, link.eventId)),
    db
      .select()
      .from(lodgingRoomDetails)
      .where(eq(lodgingRoomDetails.eventId, link.eventId)),
    db
      .select()
      .from(lodgingGuests)
      .where(eq(lodgingGuests.eventId, link.eventId)),
  ]);
  const schoolMap = new Map(schools.map((row) => [row.id, row.name]));
  const detailMap = new Map(details.map((row) => [row.roomId, row]));
  const guestsByRoom = new Map<string, typeof guests>();
  for (const guest of guests) {
    const list = guestsByRoom.get(guest.roomId) ?? [];
    list.push(guest);
    guestsByRoom.set(guest.roomId, list);
  }
  return (
    <main
      className="shared-lodging-page event-theme"
      data-theme={link.themeColor}
    >
      <header>
        <span className="eyebrow">MAJUTUSNIMEKIRI</span>
        <h1>{link.eventName}</h1>
        <p>Majutusinfo hotellile ja majutusasutustele.</p>
      </header>
      {units.map((unit) => {
        const unitRooms = rooms
          .filter((room) => room.unitId === unit.id)
          .sort((a, b) => Number(a.roomNumber) - Number(b.roomNumber));
        return (
          <section className="shared-lodging-unit" key={unit.id}>
            <h2>{unit.name}</h2>
            <div className="shared-lodging-table">
              <div className="shared-lodging-row shared-lodging-head">
                <span>Tuba</span>
                <span>Koht</span>
                <span>Ööbija</span>
                <span>Sünniaeg</span>
                <span>Majutuse saaja</span>
                <span>Periood</span>
                <span>Info</span>
              </div>
              {unitRooms.flatMap((room) => {
                const booking = bookings.find(
                  (row) =>
                    row.roomId === room.id ||
                    (!row.roomId && row.unitId === unit.id),
                );
                const detail = detailMap.get(room.id);
                const roomGuests = guestsByRoom.get(room.id) ?? [];
                const slots = room.capacity + (detail?.extraBed ? 1 : 0);
                return Array.from({ length: slots }, (_, index) => {
                  const slot = index + 1;
                  return (
                    <div
                      className={`shared-lodging-row ${booking?.wantsThursday ? "shared-lodging-thursday" : ""}`}
                      key={`${room.id}-${slot}`}
                    >
                      <strong>{slot === 1 ? lodgingRoomName(room) : ""}</strong>
                      <span>
                        {slot > room.capacity ? "Lisavoodi" : `Koht ${slot}`}
                      </span>
                      <span>
                        {roomGuests.find((guest) => guest.slotNumber === slot)
                          ?.fullName ?? ""}
                      </span>
                      <span>
                        {displayBirthDate(
                          roomGuests.find((guest) => guest.slotNumber === slot)
                            ?.birthDate,
                        )}
                      </span>
                      <span>{bookingOwnerLabel(booking, schoolMap)}</span>
                      <span>
                        {booking?.wantsThursday
                          ? "Neljapäev–pühapäev"
                          : "Reede–pühapäev"}
                      </span>
                      <span>{slot === 1 ? (detail?.info ?? "") : ""}</span>
                    </div>
                  );
                });
              })}
            </div>
          </section>
        );
      })}
    </main>
  );
}
