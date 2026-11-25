"use server";

import { and, eq, inArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireSystemAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  defaultLodgingCatalogId,
  lodgingCatalogs,
  lodgingPriceGroup,
  lodgingRooms,
  lodgingUnitKind,
  lodgingUnits,
} from "@/db/schema";

export async function createLodgingUnitAction(formData: FormData) {
  await requireSystemAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const catalogId = String(
    formData.get("catalogId") ?? defaultLodgingCatalogId,
  );
  const [catalog] = /^[0-9a-f-]{36}$/i.test(catalogId)
    ? await getDatabase()
        .select({ id: lodgingCatalogs.id })
        .from(lodgingCatalogs)
        .where(eq(lodgingCatalogs.id, catalogId))
        .limit(1)
    : [];
  if (!catalog) return;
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
      catalogId,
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
  const catalogId = String(
    formData.get("catalogId") ?? defaultLodgingCatalogId,
  );
  if (!/^[0-9a-f-]{36}$/i.test(unitId) || !/^[0-9a-f-]{36}$/i.test(catalogId))
    return;
  const [unit] = await getDatabase()
    .select({ id: lodgingUnits.id })
    .from(lodgingUnits)
    .where(
      and(eq(lodgingUnits.id, unitId), eq(lodgingUnits.catalogId, catalogId)),
    )
    .limit(1);
  if (!unit) return;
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

export async function createLodgingCatalogAction(
  _previous: { error?: string },
  formData: FormData,
): Promise<{ error?: string }> {
  await requireSystemAdmin();
  const name = String(formData.get("name") ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (!name || name.length > 160)
    return { error: "Sisesta alusnimekirja nimi (kuni 160 märki)." };
  let id: string;
  try {
    const [created] = await getDatabase()
      .insert(lodgingCatalogs)
      .values({
        name,
        normalizedName: name.normalize("NFKC").toLocaleLowerCase("et"),
      })
      .onConflictDoNothing()
      .returning({ id: lodgingCatalogs.id });
    if (!created) return { error: "Selle nimega alusnimekiri on juba olemas." };
    id = created.id;
  } catch {
    return { error: "Alusnimekirja loomine ebaõnnestus. Proovi uuesti." };
  }
  revalidatePath("/haldus/majutuskohad");
  revalidatePath("/haldus/uritused/uus");
  redirect(`/haldus/majutuskohad?catalogId=${id}`);
}
