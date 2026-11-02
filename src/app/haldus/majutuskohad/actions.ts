"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireSystemAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  lodgingPriceGroup,
  lodgingRooms,
  lodgingUnitKind,
  lodgingUnits,
} from "@/db/schema";

export async function createLodgingUnitAction(formData: FormData) {
  await requireSystemAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const kind = String(formData.get("kind") ?? "");
  const displayOrder = Number(formData.get("displayOrder"));
  if (
    !name ||
    !lodgingUnitKind.enumValues.includes(kind as never) ||
    !Number.isInteger(displayOrder)
  )
    return;
  await getDatabase()
    .insert(lodgingUnits)
    .values({
      name,
      kind: kind as (typeof lodgingUnitKind.enumValues)[number],
      displayOrder,
    })
    .onConflictDoNothing();
  revalidatePath("/haldus/majutuskohad");
}

export async function createLodgingRoomAction(formData: FormData) {
  await requireSystemAdmin();
  const unitId = String(formData.get("unitId") ?? "");
  const roomNumber = String(formData.get("roomNumber") ?? "").trim();
  const floor = String(formData.get("floor") ?? "").trim() || null;
  const roomType = String(formData.get("roomType") ?? "").trim();
  const capacity = Number(formData.get("capacity"));
  const priceGroup = String(formData.get("priceGroup") ?? "");
  if (
    !unitId ||
    !roomNumber ||
    !roomType ||
    !Number.isInteger(capacity) ||
    capacity < 1 ||
    !lodgingPriceGroup.enumValues.includes(priceGroup as never)
  )
    return;
  await getDatabase()
    .insert(lodgingRooms)
    .values({
      unitId,
      roomNumber,
      floor,
      roomType,
      capacity,
      priceGroup: priceGroup as (typeof lodgingPriceGroup.enumValues)[number],
    })
    .onConflictDoNothing();
  revalidatePath("/haldus/majutuskohad");
}

export async function updateLodgingRoomCatalogAction(formData: FormData) {
  await requireSystemAdmin();
  const roomId = String(formData.get("roomId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(roomId)) return;
  await getDatabase()
    .update(lodgingRooms)
    .set({
      active: formData.get(`active:${roomId}`) === "on",
      largeRoomNote: formData.get(`largeRoomNote:${roomId}`) === "on",
      updatedAt: new Date(),
    })
    .where(eq(lodgingRooms.id, roomId));
  revalidatePath("/haldus/majutuskohad");
}

export async function updateAllLodgingRoomsCatalogAction(formData: FormData) {
  await requireSystemAdmin();
  const roomIds = [...new Set(formData.getAll("roomIds").map(String))];
  if (
    roomIds.length === 0 ||
    roomIds.length > 1000 ||
    roomIds.some((id) => !/^[0-9a-f-]{36}$/i.test(id))
  )
    return;

  const db = getDatabase();
  const updatedAt = new Date();
  await db.transaction(async (tx) => {
    for (const active of [false, true]) {
      for (const largeRoomNote of [false, true]) {
        const ids = roomIds.filter(
          (id) =>
            (formData.get(`active:${id}`) === "on") === active &&
            (formData.get(`largeRoomNote:${id}`) === "on") === largeRoomNote,
        );
        if (!ids.length) continue;
        await tx
          .update(lodgingRooms)
          .set({ active, largeRoomNote, updatedAt })
          .where(inArray(lodgingRooms.id, ids));
      }
    }
  });
  revalidatePath("/haldus/majutuskohad");
}

export async function autosaveCatalogRoomAction(
  roomId: string,
  field: "active" | "largeRoomNote",
  value: boolean,
): Promise<{ error?: string }> {
  await requireSystemAdmin();
  if (
    !/^[0-9a-f-]{36}$/i.test(roomId) ||
    !["active", "largeRoomNote"].includes(field) ||
    typeof value !== "boolean"
  )
    return { error: "Vigane toa valik." };
  try {
    const rows = await getDatabase()
      .update(lodgingRooms)
      .set({ [field]: value, updatedAt: new Date() })
      .where(eq(lodgingRooms.id, roomId))
      .returning({ id: lodgingRooms.id });
    if (!rows.length) return { error: "Tuba ei leitud." };
  } catch {
    return { error: "Muudatust ei salvestatud. Proovi uuesti." };
  }
  revalidatePath("/haldus/majutuskohad");
  return {};
}
