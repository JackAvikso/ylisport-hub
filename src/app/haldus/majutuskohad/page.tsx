import { AppSelect } from "@/components/app-select";
import { asc } from "drizzle-orm";
import { requireSystemAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { lodgingRooms, lodgingUnits } from "@/db/schema";
import { lodgingPriceGroups } from "@/lodging/catalog";
import { ensureLodgingCatalog } from "@/lodging/service";
import {
  createLodgingRoomAction,
  createLodgingUnitAction,
  updateAllLodgingRoomsCatalogAction,
  updateLodgingRoomCatalogAction,
} from "./actions";

export default async function LodgingCatalogPage() {
  await requireSystemAdmin();
  await ensureLodgingCatalog();
  const db = getDatabase();
  const [units, rooms] = await Promise.all([
    db.select().from(lodgingUnits).orderBy(asc(lodgingUnits.displayOrder)),
    db.select().from(lodgingRooms),
  ]);
  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">SÜSTEEM</span>
          <h1>Majutuskohtade alusnimekiri</h1>
          <p>
            Siin hallatakse kõikidel üritustel kasutatavaid hooneid ja tube.
          </p>
        </div>
      </header>
      <section className="data-panel">
        <h2>Lisa majutusüksus</h2>
        <form action={createLodgingUnitAction} className="inline-form">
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
            <input min="1" name="displayOrder" required type="number" />
          </label>
          <button className="primary-button" type="submit">
            Lisa
          </button>
        </form>
      </section>
      <section className="data-panel">
        <h2>Lisa tuba</h2>
        <form
          action={createLodgingRoomAction}
          className="inline-form lodging-catalog-form"
        >
          <label>
            Majutusüksus
            <AppSelect name="unitId" required>
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.name}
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
          <button className="primary-button" type="submit">
            Lisa tuba
          </button>
        </form>
      </section>
      <form
        action={updateAllLodgingRoomsCatalogAction}
        className="lodging-catalog-bulk-form"
      >
        <div className="lodging-catalog-bulk-actions">
          <p>Muuda tubade valikuid ja salvesta need korraga.</p>
          <button className="primary-button" type="submit">
            Salvesta kõik muudatused
          </button>
        </div>
        {units.map((unit) => (
          <section className="data-panel" key={unit.id}>
            <h2>{unit.name}</h2>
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
                  <div className="simple-table-row" key={room.id}>
                    <input name="roomIds" type="hidden" value={room.id} />
                    <strong>{room.roomNumber}</strong>
                    <span>{room.floor ?? "—"}</span>
                    <span>{room.roomType}</span>
                    <span>{room.capacity}</span>
                    <label className="checkbox-label">
                      <input
                        defaultChecked={room.largeRoomNote}
                        name={`largeRoomNote:${room.id}`}
                        type="checkbox"
                      />{" "}
                      Jah
                    </label>
                    <label className="checkbox-label">
                      <input
                        defaultChecked={room.active}
                        name={`active:${room.id}`}
                        type="checkbox"
                      />{" "}
                      Jah
                    </label>
                    <button
                      className="link-button"
                      formAction={updateLodgingRoomCatalogAction}
                      name="roomId"
                      type="submit"
                      value={room.id}
                    >
                      Salvesta
                    </button>
                  </div>
                ))}
            </div>
          </section>
        ))}
        <div className="lodging-catalog-bulk-actions is-bottom">
          <button className="primary-button" type="submit">
            Salvesta kõik muudatused
          </button>
        </div>
      </form>
    </>
  );
}
