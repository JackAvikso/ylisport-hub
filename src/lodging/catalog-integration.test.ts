import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { getDatabase, closeDatabase } from "@/db/client";
import {
  defaultLodgingCatalogId,
  events,
  lodgingBookings,
  lodgingCatalogs,
  lodgingRooms,
  lodgingSettings,
  lodgingUnits,
  users,
} from "@/db/schema";
import {
  ensureEventLodging,
  ensureLodgingCatalog,
  getEventLodgingInventory,
} from "./service";
import {
  saveLodgingRoomAction,
  updateLodgingBookingAction,
  setLodgingOpenAction,
  updateLodgingPricesAction,
  setRoomExtraBedAction,
} from "@/app/haldus/uritused/[eventId]/majutus/actions";

const actor = vi.hoisted(() => ({ id: "", sessionId: "" }));
vi.mock("@/auth/session", () => ({
  requireEventAdmin: async () => ({ user: actor, role: "admin" }),
  requireEventRegistrationEditor: async () => ({ user: actor, role: "admin" }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

describe.skipIf(process.env.RUN_LOCAL_LODGING_TESTS !== "1")(
  "asukohapõhised majutuse alusnimekirjad",
  () => {
    const catalogIds: string[] = [],
      eventIds: string[] = [],
      unitIds: string[] = [];
    let roomA: string, roomB: string, houseRoom: string;
    beforeAll(async () => {
      await ensureLodgingCatalog();
      const db = getDatabase();
      const [user] = await db
        .insert(users)
        .values({
          username: `lodging-test-${randomUUID()}`,
          passwordHash: "unused",
          isSystemAdmin: true,
        })
        .returning();
      actor.id = user.id;
      for (let index = 0; index < 3; index++) {
        const name = `Koht ${randomUUID()}`;
        const [catalog] = await db
          .insert(lodgingCatalogs)
          .values({ name, normalizedName: name.toLowerCase() })
          .returning();
        catalogIds.push(catalog.id);
        const [event] = await db
          .insert(events)
          .values({
            name,
            publicSlug: randomUUID(),
            lodgingCatalogId: catalog.id,
          })
          .returning();
        eventIds.push(event.id);
        if (index === 2) continue;
        const [unit] = await db
          .insert(lodgingUnits)
          .values({
            name: "Hotell",
            kind: "hotel",
            displayOrder: 1,
            catalogId: catalog.id,
          })
          .returning();
        unitIds.push(unit.id);
        const [room] = await db
          .insert(lodgingRooms)
          .values({
            unitId: unit.id,
            roomNumber: "101",
            roomType: "Kahekohaline",
            capacity: 2,
            priceGroup: "hotel_double",
          })
          .returning();
        if (index === 0) roomA = room.id;
        else roomB = room.id;
      }
      const [house] = await db
        .insert(lodgingUnits)
        .values({
          name: "Maja",
          kind: "house",
          displayOrder: 2,
          catalogId: catalogIds[0],
        })
        .returning();
      unitIds.push(house.id);
      const [room] = await db
        .insert(lodgingRooms)
        .values({
          unitId: house.id,
          roomNumber: "1",
          roomType: "Kahekohaline",
          capacity: 2,
          priceGroup: "house",
        })
        .returning();
      houseRoom = room.id;
      const [emptyUnit] = await db
        .insert(lodgingUnits)
        .values({
          name: "Tühi hoone",
          kind: "hostel",
          displayOrder: 3,
          catalogId: catalogIds[0],
        })
        .returning();
      unitIds.push(emptyUnit.id);
    });
    afterAll(async () => {
      const db = getDatabase();
      if (eventIds.length)
        await db.delete(events).where(inArray(events.id, eventIds));
      if (unitIds.length)
        await db.delete(lodgingUnits).where(inArray(lodgingUnits.id, unitIds));
      if (catalogIds.length)
        await db
          .delete(lodgingCatalogs)
          .where(inArray(lodgingCatalogs.id, catalogIds));
      if (actor.id) await db.delete(users).where(eq(users.id, actor.id));
      await closeDatabase();
    });
    it("säilitab Kääriku ning ei külva selle tube teistesse nimekirjadesse", async () => {
      const before = await getDatabase()
        .select()
        .from(lodgingUnits)
        .where(eq(lodgingUnits.catalogId, catalogIds[0]));
      await ensureLodgingCatalog();
      const after = await getDatabase()
        .select()
        .from(lodgingUnits)
        .where(eq(lodgingUnits.catalogId, catalogIds[0]));
      expect(after.map((row) => row.id)).toEqual(before.map((row) => row.id));
      const [defaultCatalog] = await getDatabase()
        .select()
        .from(lodgingCatalogs)
        .where(eq(lodgingCatalogs.id, defaultLodgingCatalogId));
      expect(defaultCatalog.name).toBe("Kääriku");
    });
    it("lubab eri nimekirjades sama hoonenime, järjestust ja toanumbrit", async () => {
      const inventories = await Promise.all(
        eventIds.slice(0, 2).map(getEventLodgingInventory),
      );
      expect(inventories[0].units[0].name).toBe("Hotell");
      expect(inventories[1].units[0].name).toBe("Hotell");
      expect(inventories[0].rooms.map((room) => room.id)).toContain(roomA);
      expect(inventories[0].rooms.map((room) => room.id)).not.toContain(roomB);
      expect(inventories[1].rooms.map((room) => room.id)).toEqual([roomB]);
    });
    it("loob idempotentselt ainult ürituse valitud nimekirja majutusmäärangud", async () => {
      await ensureEventLodging(eventIds[0]);
      await ensureEventLodging(eventIds[0]);
      const bookings = await getDatabase()
        .select()
        .from(lodgingBookings)
        .where(eq(lodgingBookings.eventId, eventIds[0]));
      expect(bookings).toHaveLength(2);
      expect(bookings.map((row) => row.roomId)).toContain(roomA);
      expect(bookings.map((row) => row.roomId)).not.toContain(roomB);
      expect(bookings.filter((row) => row.roomId === null)).toHaveLength(1);
    });
    it("tühi nimekiri ei saa Kääriku tube", async () => {
      await ensureEventLodging(eventIds[2]);
      expect((await getEventLodgingInventory(eventIds[2])).rooms).toHaveLength(
        0,
      );
      expect(
        await getDatabase()
          .select()
          .from(lodgingBookings)
          .where(eq(lodgingBookings.eventId, eventIds[2])),
      ).toHaveLength(0);
    });
    it("tõrjub teise nimekirja või sama maja teise määrangu toa käsitsi saatmise", async () => {
      await ensureEventLodging(eventIds[0]);
      const [booking] = await getDatabase()
        .select()
        .from(lodgingBookings)
        .where(eq(lodgingBookings.roomId, roomA));
      for (const roomId of [roomB, houseRoom]) {
        const data = new FormData();
        data.set("eventId", eventIds[0]);
        data.set("bookingId", booking.id);
        data.set("roomId", roomId);
        data.set("guest_1", "Test Ööbija");
        data.set("birthDate_1", "2000-01-01");
        expect((await saveLodgingRoomAction({}, data)).error).toContain(
          "ei kuulu",
        );
      }
    });
    it("väljalülitatud majutus ei loo kohti ning tõrjub määramise ja ööbijad", async () => {
      const db = getDatabase();
      await db
        .update(events)
        .set({ lodgingEnabled: false })
        .where(eq(events.id, eventIds[1]));
      await ensureEventLodging(eventIds[1]);
      expect(await getEventLodgingInventory(eventIds[1])).toEqual({
        catalog: null,
        units: [],
        rooms: [],
      });
      expect(
        await db
          .select()
          .from(lodgingBookings)
          .where(eq(lodgingBookings.eventId, eventIds[1])),
      ).toHaveLength(0);
      const data = new FormData();
      data.set("eventId", eventIds[1]);
      data.set("roomId", roomB);
      expect((await updateLodgingBookingAction({}, data)).error).toBe(
        "Üritusel ei pakuta majutust.",
      );
      expect((await saveLodgingRoomAction({}, data)).error).toBe(
        "Üritusel ei pakuta majutust.",
      );
      for (const action of [
        setLodgingOpenAction,
        updateLodgingPricesAction,
        setRoomExtraBedAction,
      ])
        await action(data);
      expect(
        await db
          .select()
          .from(lodgingSettings)
          .where(eq(lodgingSettings.eventId, eventIds[1])),
      ).toHaveLength(0);
      await db
        .update(events)
        .set({ lodgingEnabled: true, status: "active" })
        .where(eq(events.id, eventIds[1]));
      await ensureEventLodging(eventIds[1]);
      const before = await db
        .select()
        .from(lodgingBookings)
        .where(eq(lodgingBookings.eventId, eventIds[1]));
      expect(before).toHaveLength(1);
      await db
        .update(events)
        .set({ lodgingEnabled: false })
        .where(eq(events.id, eventIds[1]));
      await ensureEventLodging(eventIds[1]);
      await db
        .update(events)
        .set({ lodgingEnabled: true })
        .where(eq(events.id, eventIds[1]));
      await ensureEventLodging(eventIds[1]);
      expect(
        await db
          .select()
          .from(lodgingBookings)
          .where(eq(lodgingBookings.eventId, eventIds[1])),
      ).toEqual(before);
    });
  },
);
