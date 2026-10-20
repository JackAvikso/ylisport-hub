import { and, asc, eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import {
  lodgingBookings,
  lodgingEventPrices,
  lodgingPriceGroup,
  lodgingRooms,
  lodgingSettings,
  lodgingUnits,
} from "@/db/schema";
import { defaultLodgingCatalog } from "./catalog";

export async function ensureLodgingCatalog() {
  const db = getDatabase();
  for (const unit of defaultLodgingCatalog) {
    await db
      .insert(lodgingUnits)
      .values({
        name: unit.name,
        kind: unit.kind,
        displayOrder: unit.displayOrder,
      })
      .onConflictDoNothing();
    const [storedUnit] = await db
      .select({ id: lodgingUnits.id })
      .from(lodgingUnits)
      .where(eq(lodgingUnits.name, unit.name))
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
    .where(eq(lodgingUnits.active, true))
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
