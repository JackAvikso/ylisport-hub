import { notFound } from "next/navigation";
import { CreateLodgingCatalogForm } from "./create-catalog-form";
import { CatalogRoomRow } from "./catalog-room-row";
import { AppSelect } from "@/components/app-select";
import { asc, eq } from "drizzle-orm";
import { requireSystemAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  defaultLodgingCatalogId,
  lodgingCatalogs,
  lodgingRooms,
  lodgingUnits,
} from "@/db/schema";
import { lodgingUnitName } from "@/lodging/room-name";
import { lodgingPriceGroups } from "@/lodging/catalog";
import { ensureLodgingCatalog } from "@/lodging/service";
import { createLodgingRoomAction, createLodgingUnitAction } from "./actions";

export default async function LodgingCatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ catalogId?: string }>;
}) {
  await requireSystemAdmin();
  await ensureLodgingCatalog();
  const db = getDatabase();
  const { catalogId = defaultLodgingCatalogId } = await searchParams;
  const catalogs = await db
    .select()
    .from(lodgingCatalogs)
    .orderBy(asc(lodgingCatalogs.name));
  const selected = catalogs.find((catalog) => catalog.id === catalogId);
  if (!selected) notFound();
  const [units, roomRows] = await Promise.all([
    db
      .select()
      .from(lodgingUnits)
      .where(eq(lodgingUnits.catalogId, catalogId))
      .orderBy(asc(lodgingUnits.displayOrder)),
    db
      .select({ room: lodgingRooms })
      .from(lodgingRooms)
      .innerJoin(lodgingUnits, eq(lodgingUnits.id, lodgingRooms.unitId))
      .where(eq(lodgingUnits.catalogId, catalogId)),
  ]);
  const rooms = roomRows.map((row) => row.room);
  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">SÜSTEEM</span>
          <h1>Majutuskohtade alusnimekirjad</h1>
          <p>
            Vali majutuskoht ning halda selle hooneid ja tube. Ürituse loomisel
            valid kasutatava alusnimekirja.
          </p>
        </div>
      </header>
      <section className="data-panel">
        <form method="get" className="inline-form">
          <label>
            Majutuse alusnimekiri
            <AppSelect
              key={catalogId}
              name="catalogId"
              defaultValue={catalogId}
            >
              {catalogs.map((catalog) => (
                <option key={catalog.id} value={catalog.id}>
                  {catalog.name}
                </option>
              ))}
            </AppSelect>
          </label>
          <button className="secondary-button" type="submit">
            Näita nimekirja
          </button>
        </form>
        <details className="lodging-catalog-create">
          <summary>Loo uus alusnimekiri</summary>
          <CreateLodgingCatalogForm />
        </details>
      </section>
      <section className="data-panel">
        <h2>{selected.name}</h2>
        <p>
          {units.length} majutusüksust · {rooms.length} tuba
        </p>
        {units.length === 0 ? (
          <p>Nimekiri on tühi. Lisa majutusüksus ja seejärel selle toad.</p>
        ) : null}
      </section>
      <section className="data-panel">
        <h2>Lisa majutusüksus</h2>
        <form
          key={catalogId}
          action={createLodgingUnitAction}
          className="inline-form"
        >
          <input name="catalogId" type="hidden" value={catalogId} />
          <label>
            Nimi
            <input name="name" required />
          </label>
          <label>
            Liik
            <AppSelect name="kind">
              <option value="hotel">Hotell</option>
              <option value="hostel">Hostel</option>
              <option value="house">Maja</option>
            </AppSelect>
          </label>
          <label>
            Järjekord
            <input
              min="1"
              name="displayOrder"
              defaultValue={
                Math.max(0, ...units.map((unit) => unit.displayOrder)) + 1
              }
              required
              type="number"
            />
          </label>
          <button className="primary-button" type="submit">
            Lisa
          </button>
        </form>
      </section>
      <section className="data-panel">
        <h2>Lisa tuba</h2>
        <form
          key={catalogId}
          action={createLodgingRoomAction}
          className="inline-form lodging-catalog-form"
        >
          <input name="catalogId" type="hidden" value={catalogId} />
          <label>
            Majutusüksus
            <AppSelect name="unitId" required disabled={!units.length}>
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {lodgingUnitName(unit.name)}
                </option>
              ))}
            </AppSelect>
          </label>
          <label>
            Toa number
            <input name="roomNumber" required />
          </label>
          <label>
            Korrus
            <input name="floor" />
          </label>
          <label>
            Toa liik
            <input name="roomType" required />
          </label>
          <label>
            Kohti
            <input min="1" name="capacity" required type="number" />
          </label>
          <label>
            Hinnagrupp
            <AppSelect name="priceGroup">
              {lodgingPriceGroups.map((group) => (
                <option key={group.value} value={group.value}>
                  {group.label}
                </option>
              ))}
            </AppSelect>
          </label>
          <button
            className="primary-button"
            type="submit"
            disabled={!units.length}
          >
            Lisa tuba
          </button>
        </form>
      </section>
      <div className="lodging-catalog-bulk-form">
        <p>Tubade valikute muudatused salvestuvad automaatselt.</p>
        {units.map((unit) => (
          <section className="data-panel" key={unit.id}>
            <h2>{lodgingUnitName(unit.name)}</h2>
            <div className="simple-table lodging-catalog-table">
              <div className="simple-table-row simple-table-head">
                <span>Tuba</span>
                <span>Korrus</span>
                <span>Liik</span>
                <span>Kohti</span>
                <span>Suurem tuba</span>
                <span>Kasutuses</span>
                <span></span>
              </div>
              {rooms
                .filter((room) => room.unitId === unit.id)
                .sort((a, b) => Number(a.roomNumber) - Number(b.roomNumber))
                .map((room) => (
                  <CatalogRoomRow key={room.id} room={room} />
                ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
