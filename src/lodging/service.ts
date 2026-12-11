import { and, asc, eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import {
  lodgingCatalogs,
  defaultLodgingCatalogId,
  events,
  lodgingBookings,
  lodgingEventPrices,
  lodgingPriceGroup,
  lodgingRooms,
  lodgingSettings,
  lodgingUnits,
} from "@/db/schema";
import {
  defaultLodgingCatalog,
  extraBedPriceCents,
  type LodgingPriceGroup,
} from "./catalog";

export async function ensureLodgingCatalog() {
  const db = getDatabase();
  await db
    .insert(lodgingCatalogs)
    .values({
      id: defaultLodgingCatalogId,
      name: "Kääriku",
      normalizedName: "kääriku",
    })
    .onConflictDoNothing();
  for (const unit of defaultLodgingCatalog) {
    await db
      .insert(lodgingUnits)
      .values({
        catalogId: defaultLodgingCatalogId,
        name: unit.name,
        kind: unit.kind,
        displayOrder: unit.displayOrder,
      })
      .onConflictDoNothing();
    const [storedUnit] = await db
      .select({ id: lodgingUnits.id })
      .from(lodgingUnits)
      .where(
        and(
          eq(lodgingUnits.catalogId, defaultLodgingCatalogId),
          eq(lodgingUnits.name, unit.name),
        ),
      )
      .limit(1);
    if (!storedUnit) continue;
    await db
      .insert(lodgingRooms)
      .values(
        unit.rooms.map((room) => ({
          unitId: storedUnit.id,
          roomNumber: room.roomNumber,
          floor: room.floor,
          roomType: room.roomType,
          capacity: room.capacity,
          priceGroup: room.priceGroup,
          largeRoomNote: room.largeRoomNote ?? false,
        })),
      )
      .onConflictDoNothing();
  }
}

export async function ensureEventLodging(eventId: string) {
  const db = getDatabase();
  await ensureLodgingCatalog();
  const [event] = await db
    .select({
      catalogId: events.lodgingCatalogId,
      enabled: events.lodgingEnabled,
    })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event?.enabled) return;
  await db.insert(lodgingSettings).values({ eventId }).onConflictDoNothing();
  await db
    .insert(lodgingEventPrices)
    .values(
      lodgingPriceGroup.enumValues.map((priceGroup) => ({
        eventId,
        priceGroup,
        priceCents: 0,
      })),
    )
    .onConflictDoNothing();

  const units = await db
    .select({ id: lodgingUnits.id, kind: lodgingUnits.kind })
    .from(lodgingUnits)
    .where(
      and(
        eq(lodgingUnits.active, true),
        eq(lodgingUnits.catalogId, event.catalogId),
      ),
    )
    .orderBy(asc(lodgingUnits.displayOrder));
  for (const unit of units) {
    if (unit.kind === "house") {
      await db
        .insert(lodgingBookings)
        .values({ eventId, unitId: unit.id, roomId: null })
        .onConflictDoNothing();
      continue;
    }
    const rooms = await db
      .select({ id: lodgingRooms.id })
      .from(lodgingRooms)
      .where(
        and(eq(lodgingRooms.unitId, unit.id), eq(lodgingRooms.active, true)),
      );
    if (!rooms.length) continue;
    await db
      .insert(lodgingBookings)
      .values(
        rooms.map((room) => ({
          eventId,
          unitId: unit.id,
          roomId: room.id,
        })),
      )
      .onConflictDoNothing();
  }
}

export function effectiveBookingPrice(input: {
  priceOverrideCents: number | null;
  groupPriceCents: number | null;
  wantsThursday: boolean;
  organizerAssigned?: boolean;
  extraBedCents?: number;
}) {
  if (input.organizerAssigned) return 0;
  const base = input.priceOverrideCents ?? input.groupPriceCents ?? 0;
  return (
    (input.wantsThursday ? base + Math.round(base / 2) : base) +
    (input.extraBedCents ?? 0)
  );
}

export function priceEventLodgingBooking(
  booking: Pick<
    typeof lodgingBookings.$inferSelect,
    "roomId" | "priceOverrideCents" | "wantsThursday" | "organizerAssigned"
  >,
  bookingRooms: Array<
    Pick<typeof lodgingRooms.$inferSelect, "id" | "priceGroup">
  >,
  priceMap: ReadonlyMap<LodgingPriceGroup, number>,
  extraBedRoomIds: ReadonlySet<string>,
) {
  const group = booking.roomId
    ? (bookingRooms[0]?.priceGroup ?? "house")
    : "house";
  return effectiveBookingPrice({
    priceOverrideCents: booking.priceOverrideCents,
    groupPriceCents: priceMap.get(group) ?? 0,
    wantsThursday: booking.wantsThursday,
    organizerAssigned: booking.organizerAssigned,
    extraBedCents:
      bookingRooms.filter((room) => extraBedRoomIds.has(room.id)).length *
      extraBedPriceCents,
  });
}

export async function getEventLodgingInventory(eventId: string) {
  const db = getDatabase();
  const [event] = await db
    .select({
      catalogId: events.lodgingCatalogId,
      enabled: events.lodgingEnabled,
    })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event?.enabled) return { catalog: null, units: [], rooms: [] };
  const [catalog] = await db
    .select()
    .from(lodgingCatalogs)
    .where(eq(lodgingCatalogs.id, event.catalogId))
    .limit(1);
  const units = await db
    .select()
    .from(lodgingUnits)
    .where(
      and(
        eq(lodgingUnits.catalogId, event.catalogId),
        eq(lodgingUnits.active, true),
      ),
    )
    .orderBy(asc(lodgingUnits.displayOrder));
  const rooms = await db
    .select({ room: lodgingRooms })
    .from(lodgingRooms)
    .innerJoin(lodgingUnits, eq(lodgingUnits.id, lodgingRooms.unitId))
    .where(
      and(
        eq(lodgingUnits.catalogId, event.catalogId),
        eq(lodgingUnits.active, true),
        eq(lodgingRooms.active, true),
      ),
    );
  return {
    catalog: catalog ?? null,
    units,
    rooms: rooms.map((row) => row.room),
  };
}

export async function isEventLodgingEnabled(eventId: string) {
  const [event] = await getDatabase()
    .select({ enabled: events.lodgingEnabled })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  return event?.enabled === true;
}
