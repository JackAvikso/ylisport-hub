import { EventPageEyebrow } from "@/app/haldus/uritused/[eventId]/event-breadcrumb";
import { EstonianDateTimeInput } from "@/components/estonian-date-time-input";
import { getEventLodgingInventory } from "@/lodging/service";
import { completeGuest } from "@/lodging/guest";
import { AppSelect } from "@/components/app-select";
import { and, asc, eq } from "drizzle-orm";
import Link from "next/link";
import { LodgingSummaryTable } from "./lodging-summary-table";
import { UnassignedRoomsFilter } from "./unassigned-rooms-filter";
import { redirect } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
import { can } from "@/auth/permissions";
import { getDatabase } from "@/db/client";
import {
  events,
  lodgingBookings,
  lodgingEventPrices,
  lodgingGuests,
  lodgingRepresentativeAssignments,
  lodgingRoomDetails,
  lodgingSchools,
  lodgingSettings,
  schoolCatalog,
} from "@/db/schema";
import {
  lodgingPriceGroupLabel,
  lodgingPriceGroups,
  type LodgingPriceGroup,
} from "@/lodging/catalog";
import {
  ensureEventLodging,
  priceEventLodgingBooking,
} from "@/lodging/service";
import { bookingOwnerLabel } from "@/lodging/booking-owner";
import { lodgingRoomName, lodgingUnitName } from "@/lodging/room-name";
import {
  setLodgingDeadlineAction,
  setLodgingOpenAction,
  setRoomExtraBedAction,
  updateLodgingPricesAction,
} from "./actions";
import { LodgingBookingForm } from "./booking-form";
import { LodgingRoomForm } from "./room-form";
import { CloseDeadlineEditor } from "./close-deadline-editor";

function euro(cents: number) {
  return new Intl.NumberFormat("et-EE", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

export default async function LodgingPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{
    vaade?: string | string[];
    jaotis?: string | string[];
    maaramata?: string;
    kool?: string | string[];
    majutuskoht?: string | string[];
    tyyp?: string;
  }>;
}) {
  const { eventId } = await params;
  const query = await searchParams;
  const access = await requireEventAccess(eventId);
  if (!can(access.role, "lodging:view"))
    redirect(`/haldus/uritused/${eventId}?error=forbidden`);
  if (access.role !== "director") await ensureEventLodging(eventId);
  const db = getDatabase();
  const inventory = await getEventLodgingInventory(eventId);
  const [
    [event],
    [settings],
    schools,
    prices,
    units,
    rooms,
    bookings,
    details,
    guests,
    representativeAssignments,
  ] = await Promise.all([
    db.select().from(events).where(eq(events.id, eventId)).limit(1),
    db
      .select()
      .from(lodgingSettings)
      .where(eq(lodgingSettings.eventId, eventId))
      .limit(1),
    db
      .select({ id: lodgingSchools.id, name: schoolCatalog.shortName })
      .from(lodgingSchools)
      .innerJoin(schoolCatalog, eq(schoolCatalog.id, lodgingSchools.schoolId))
      .where(eq(lodgingSchools.eventId, eventId))
      .orderBy(asc(schoolCatalog.shortName)),
    db
      .select()
      .from(lodgingEventPrices)
      .where(eq(lodgingEventPrices.eventId, eventId)),
    Promise.resolve(inventory.units),
    Promise.resolve(inventory.rooms),
    db
      .select()
      .from(lodgingBookings)
      .where(eq(lodgingBookings.eventId, eventId)),
    db
      .select()
      .from(lodgingRoomDetails)
      .where(eq(lodgingRoomDetails.eventId, eventId)),
    db.select().from(lodgingGuests).where(eq(lodgingGuests.eventId, eventId)),
    access.role === "representative"
      ? db
          .select({
            schoolId: lodgingRepresentativeAssignments.lodgingSchoolId,
          })
          .from(lodgingRepresentativeAssignments)
          .where(
            and(
              eq(lodgingRepresentativeAssignments.eventId, eventId),
              eq(lodgingRepresentativeAssignments.userId, access.user.id),
            ),
          )
          .limit(1)
      : Promise.resolve([]),
  ]);
  if (!event) return null;
  if (!event.lodgingEnabled)
    return (
      <section className="data-panel">
        <h1>Majutus</h1>
        <p>Üritusel ei pakuta majutust.</p>
        {access.role === "admin" ? (
          <a
            className="secondary-button"
            href={`/haldus/uritused/${eventId}/seaded`}
          >
            Ava majutus ürituse seadetes
          </a>
        ) : null}
      </section>
    );
  if (!settings)
    return (
      <section className="data-panel">
        <h1>Majutus</h1>
        <p>Selle ürituse majutust ei ole veel seadistatud.</p>
      </section>
    );

  const deadlineDate = settings.representativeDeadline ?? "";
  const deadlineTime = settings.representativeDeadlineTime?.slice(0, 5) ?? "";
  const deadlineLabel = deadlineDate
    ? [deadlineDate.split("-").reverse().join("."), deadlineTime]
        .filter(Boolean)
        .join(" ")
    : "Tähtaeg pole määratud";

  const representativeSchoolId = representativeAssignments[0]?.schoolId;
  const priceMap = new Map(
    prices.map((row) => [row.priceGroup, row.priceCents]),
  );
  const detailMap = new Map(details.map((row) => [row.roomId, row]));
  const schoolMap = new Map(schools.map((row) => [row.id, row.name]));
  const birthDateMap = new Map<string, Record<number, string>>();
  for (const guest of guests) {
    const dates = birthDateMap.get(guest.roomId) ?? {};
    dates[guest.slotNumber] = guest.birthDate ?? "";
    birthDateMap.set(guest.roomId, dates);
  }
  const guestMap = new Map<string, Record<number, string>>();
  for (const guest of guests) {
    const roomGuests = guestMap.get(guest.roomId) ?? {};
    roomGuests[guest.slotNumber] = guest.fullName;
    guestMap.set(guest.roomId, roomGuests);
  }
  const roomsByUnit = new Map<string, typeof rooms>();
  for (const room of rooms) {
    const list = roomsByUnit.get(room.unitId) ?? [];
    list.push(room);
    roomsByUnit.set(room.unitId, list);
  }
  for (const list of roomsByUnit.values())
    list.sort((a, b) => Number(a.roomNumber) - Number(b.roomNumber));
  const unitOrder = new Map(units.map((unit) => [unit.id, unit.displayOrder]));
  const roomNumber = new Map(rooms.map((room) => [room.id, room.roomNumber]));
  bookings.sort(
    (a, b) =>
      (unitOrder.get(a.unitId) ?? 0) - (unitOrder.get(b.unitId) ?? 0) ||
      String(a.roomId ? roomNumber.get(a.roomId) : "0").localeCompare(
        String(b.roomId ? roomNumber.get(b.roomId) : "0"),
        "et",
        { numeric: true },
      ),
  );

  const bookingRooms = (booking: (typeof bookings)[number]) =>
    booking.roomId
      ? rooms.filter((room) => room.id === booking.roomId)
      : (roomsByUnit.get(booking.unitId) ?? []);
  const groupForBooking = (
    booking: (typeof bookings)[number],
  ): LodgingPriceGroup =>
    booking.roomId
      ? (rooms.find((room) => room.id === booking.roomId)?.priceGroup ??
        "house")
      : "house";
  const extraBedRoomIds = new Set(
    details.filter((detail) => detail.extraBed).map((detail) => detail.roomId),
  );
  const bookingTotal = (booking: (typeof bookings)[number]) =>
    priceEventLodgingBooking(
      booking,
      bookingRooms(booking),
      priceMap,
      extraBedRoomIds,
    );

  const visibleBookings =
    access.role === "representative"
      ? bookings.filter(
          (booking) => booking.lodgingSchoolId === representativeSchoolId,
        )
      : bookings;
  const assignedBookings = visibleBookings.filter(
    (booking) =>
      booking.lodgingSchoolId ||
      booking.organizerAssigned ||
      booking.sponsorAssigned,
  );
  const unassignedBookings =
    access.role === "representative"
      ? []
      : bookings.filter(
          (booking) =>
            !booking.lodgingSchoolId &&
            !booking.organizerAssigned &&
            !booking.sponsorAssigned,
        );
  const assignedRoomIds = new Set(
    assignedBookings.flatMap(bookingRooms).map((room) => room.id),
  );
  const filledBeds = guests.filter(
    (guest) => assignedRoomIds.has(guest.roomId) && completeGuest(guest),
  ).length;
  const availableBeds = assignedBookings.reduce(
    (sum, booking) =>
      sum +
      bookingRooms(booking).reduce(
        (roomSum, room) =>
          roomSum + room.capacity + (detailMap.get(room.id)?.extraBed ? 1 : 0),
        0,
      ),
    0,
  );
  const canAdminEdit = access.role === "admin" && event.status !== "finished";
  const isStaff = access.role !== "representative";
  const canRepresentativeEdit =
    access.role === "representative" &&
    settings.representativeOpen &&
    event.status !== "finished";
  const requestedView = Array.isArray(query.vaade)
    ? query.vaade[0]
    : query.vaade;
  const adminView = [
    "jaotus",
    "kokkuvote",
    "majutujad",
    "sponsorid",
    "korraldajad",
  ].includes(requestedView ?? "")
    ? requestedView!
    : "jaotus";
  const focusedRoomView =
    access.role === "representative" ||
    (isStaff &&
      (adminView === "majutujad" ||
        adminView === "sponsorid" ||
        adminView === "korraldajad"));
  const requestedSchool = Array.isArray(query.kool)
    ? query.kool[0]
    : query.kool;
  const selectedSchoolId =
    access.role !== "representative" &&
    schools.some((school) => school.id === requestedSchool)
      ? requestedSchool
      : undefined;
  const schoolFilterOptions = schools.filter((school) =>
    bookings.some((booking) => booking.lodgingSchoolId === school.id),
  );
  const allRoomListBookings = isStaff
    ? adminView === "korraldajad"
      ? bookings.filter((booking) => booking.organizerAssigned)
      : adminView === "sponsorid"
        ? bookings.filter((booking) => booking.sponsorAssigned)
        : bookings.filter((booking) => booking.lodgingSchoolId)
    : assignedBookings;
  const roomListBookings =
    selectedSchoolId && adminView === "majutujad"
      ? allRoomListBookings.filter(
          (booking) => booking.lodgingSchoolId === selectedSchoolId,
        )
      : allRoomListBookings;
  const visibleUnitGroups = units
    .map((unit) => {
      const unitBookings = roomListBookings.filter(
        (booking) => booking.unitId === unit.id,
      );
      return {
        unit,
        bookings: unitBookings,
        roomCount: unitBookings.flatMap(bookingRooms).length,
      };
    })
    .filter((group) => group.bookings.length > 0);
  const requestedUnit = Array.isArray(query.majutuskoht)
    ? query.majutuskoht[0]
    : query.majutuskoht;
  const selectedUnitId = visibleUnitGroups.some(
    ({ unit }) => unit.id === requestedUnit,
  )
    ? requestedUnit
    : visibleUnitGroups[0]?.unit.id;
  const displayedUnitGroups = focusedRoomView
    ? visibleUnitGroups.filter(({ unit }) => unit.id === selectedUnitId)
    : visibleUnitGroups;
  const requestedSection = Array.isArray(query.jaotis)
    ? query.jaotis[0]
    : query.jaotis;
  const allocationSection = ["hotell", "hostel", "majad"].includes(
    requestedSection ?? "",
  )
    ? requestedSection!
    : "hotell";
  const allocationKind =
    allocationSection === "majad"
      ? "house"
      : allocationSection === "hostel"
        ? "hostel"
        : "hotel";
  const onlyUnassigned = query.maaramata === "1";
  const allocationBookings = onlyUnassigned ? unassignedBookings : bookings;
  const allocationUnits = units
    .filter((unit) => unit.kind === allocationKind)
    .map((unit) => ({
      unit,
      bookings: allocationBookings.filter(
        (booking) => booking.unitId === unit.id,
      ),
    }))
    .filter((group) => !onlyUnassigned || group.bookings.length > 0);
  const basePath = `/haldus/uritused/${eventId}/majutus`;

  const summarizeBookings = (
    school: { id: string; name: string },
    rows: typeof bookings,
  ) => {
    const price = school.id === "unassigned" ? () => 0 : bookingTotal;
    const schoolRooms = rows.flatMap(bookingRooms);
    const ids = new Set(schoolRooms.map((room) => room.id));
    const beds = schoolRooms.reduce(
      (sum, room) =>
        sum + room.capacity + (detailMap.get(room.id)?.extraBed ? 1 : 0),
      0,
    );
    const rowsByPriceGroup = new Map<LodgingPriceGroup, typeof rows>();
    for (const booking of rows) {
      const priceGroup = groupForBooking(booking);
      rowsByPriceGroup.set(priceGroup, [
        ...(rowsByPriceGroup.get(priceGroup) ?? []),
        booking,
      ]);
    }
    const typeRows = Array.from(rowsByPriceGroup).map(
      ([priceGroup, groupedBookings]) => {
        const groupedRooms = groupedBookings.flatMap(bookingRooms);
        const groupedRoomIds = new Set(groupedRooms.map((room) => room.id));
        const groupedBeds = groupedRooms.reduce(
          (sum, room) =>
            sum + room.capacity + (detailMap.get(room.id)?.extraBed ? 1 : 0),
          0,
        );
        return {
          priceGroup,
          label: lodgingPriceGroupLabel[priceGroup],
          units: groupedBookings.length,
          rooms: groupedRooms.length,
          beds: groupedBeds,
          filled: guests.filter(
            (guest) => groupedRoomIds.has(guest.roomId) && completeGuest(guest),
          ).length,
          total: groupedBookings.reduce(
            (sum, booking) => sum + price(booking),
            0,
          ),
        };
      },
    );
    return {
      school,
      units: rows.length,
      rooms: schoolRooms.length,
      beds,
      filled: guests.filter(
        (guest) => ids.has(guest.roomId) && completeGuest(guest),
      ).length,
      total: rows.reduce((sum, row) => sum + price(row), 0),
      typeRows,
    };
  };
  const summaryKinds = [
    { value: "all", label: "Kõik" },
    { value: "hotel", label: "Hotell" },
    { value: "hostel", label: "Hostel" },
    { value: "house", label: "Maja" },
  ] as const;
  const summaryKind =
    summaryKinds.find(({ value }) => value === query.tyyp)?.value ?? "all";
  const summaryUnitIds = new Set(
    units.filter((unit) => unit.kind === summaryKind).map((unit) => unit.id),
  );
  const matchesSummaryKind = (booking: (typeof bookings)[number]) =>
    summaryKind === "all" || summaryUnitIds.has(booking.unitId);
  const summaryBookings = bookings.filter(matchesSummaryKind);
  const schoolSummaries = schools.map((school) =>
    summarizeBookings(
      school,
      summaryBookings.filter(
        (booking) => booking.lodgingSchoolId === school.id,
      ),
    ),
  );
  const summaryRows = [
    ...schoolSummaries,
    summarizeBookings(
      { id: "sponsor", name: "Sponsorid" },
      summaryBookings.filter((booking) => booking.sponsorAssigned),
    ),
    summarizeBookings(
      { id: "unassigned", name: "Määramata" },
      unassignedBookings.filter(matchesSummaryKind),
    ),
    summarizeBookings(
      { id: "organizer", name: "Korraldajad" },
      summaryBookings.filter((booking) => booking.organizerAssigned),
    ),
  ].filter((row) => summaryKind === "all" || row.units > 0);

  const lodgingRoomNote =
    "Toad on tavapäraselt reedest pühapäevani (kui pole valitud neljapäevast). Helerohelisega on märgitud toad, mille kõik kohad on nime ja sünniajaga täidetud.";

  return (
    <div
      className={
        access.role === "representative"
          ? "representative-lodging-content"
          : "staff-lodging-content"
      }
    >
      {access.role !== "representative" ? (
        <p className="form-note">
          Majutuse alusnimekiri: {inventory.catalog?.name}
        </p>
      ) : null}
      <header className="page-header lodging-page-header">
        <div>
          <EventPageEyebrow current="Majutus">MAJUTUS</EventPageEyebrow>
          <h1>Majutus</h1>
          {access.role === "representative" ? <p>{lodgingRoomNote}</p> : null}
        </div>
        <div className="header-actions">
          {access.role === "representative" ? (
            <span
              className={`state ${availableBeds > filledBeds ? "state-draft" : "state-ok"}`}
            >
              {Math.max(availableBeds - filledBeds, 0)} täitmata kohta
            </span>
          ) : null}
          <span
            className={`state ${settings.representativeOpen ? "state-ok" : "state-draft"}`}
          >
            {settings.representativeOpen
              ? "Sisestamine avatud"
              : "Sisestamine suletud"}
          </span>
          {access.role !== "representative" ? (
            <a
              className="secondary-button"
              href={`/api/events/${eventId}/lodging/xlsx`}
            >
              Ekspordi Excel
            </a>
          ) : null}
        </div>
      </header>

      {access.role !== "representative" || roomListBookings.length > 0 ? (
        <section
          className={`summary-grid lodging-summary-grid${access.role === "representative" ? " lodging-summary-grid-single" : ""}`}
        >
          {access.role !== "representative" ? (
            <>
              <article>
                <strong>{unassignedBookings.length}</strong>
                <span>Määramata majutusüksust</span>
              </article>
              <article>
                <strong>{assignedBookings.length}</strong>
                <span>Määratud üksust</span>
              </article>
              <article>
                <strong>{availableBeds}</strong>
                <span>Määratud voodikohta</span>
              </article>
              <article>
                <strong>{filledBeds}</strong>
                <span>Täidetud andmetega kohta</span>
              </article>
              <article>
                <strong>{Math.max(availableBeds - filledBeds, 0)}</strong>
                <span>Täitmata kohta</span>
              </article>
            </>
          ) : null}
        </section>
      ) : null}

      {isStaff ? (
        <section className="lodging-admin-quick-grid">
          <article className="data-panel lodging-control-panel lodging-entry-control">
            <div>
              <h2>Esindajate sisestus</h2>
              <span>
                {deadlineDate ? (
                  <>
                    Sisestamise tähtaeg <strong>{deadlineLabel}</strong>
                  </>
                ) : (
                  deadlineLabel
                )}
              </span>
            </div>
            {access.role === "admin" ? (
              <div className="lodging-entry-actions">
                <details
                  className="lodging-deadline-editor"
                  key={`${deadlineDate}T${deadlineTime}`}
                >
                  <summary className="secondary-button">
                    {deadlineDate ? "Muuda tähtaega" : "Määra tähtaeg"}
                  </summary>
                  <form
                    action={setLodgingDeadlineAction}
                    className="lodging-deadline-form"
                  >
                    <input name="eventId" type="hidden" value={eventId} />
                    <EstonianDateTimeInput
                      name="deadlineLocal"
                      required
                      dateFallback={deadlineDate}
                      defaultValue={
                        deadlineDate && deadlineTime
                          ? `${deadlineDate}T${deadlineTime}`
                          : ""
                      }
                    />
                    <div className="lodging-deadline-actions">
                      <button className="secondary-button" type="submit">
                        Salvesta
                      </button>
                      <CloseDeadlineEditor />
                      {deadlineDate ? (
                        <button
                          className="secondary-button"
                          type="submit"
                          name="clearDeadline"
                          value="true"
                          formNoValidate
                        >
                          Eemalda tähtaeg
                        </button>
                      ) : null}
                    </div>
                  </form>
                </details>
                <form action={setLodgingOpenAction}>
                  <input name="eventId" type="hidden" value={eventId} />
                  <input
                    name="open"
                    type="hidden"
                    value={settings.representativeOpen ? "false" : "true"}
                  />
                  <button className="primary-button" type="submit">
                    {settings.representativeOpen
                      ? "Sulge sisestamine"
                      : "Ava sisestamine"}
                  </button>
                </form>
              </div>
            ) : null}
          </article>

          {access.role === "admin" ? (
            <article className="data-panel lodging-school-quick lodging-control-panel">
              <Link
                className="primary-button"
                href={`/haldus/uritused/${eventId}/seaded`}
              >
                Muuda ürituse kõrgkoole
              </Link>
            </article>
          ) : null}
        </section>
      ) : null}

      {isStaff ? (
        <nav aria-label="Majutuse vaated" className="lodging-view-tabs">
          <Link
            aria-current={adminView === "jaotus" ? "page" : undefined}
            className={adminView === "jaotus" ? "active" : ""}
            href={`${basePath}?vaade=jaotus&jaotis=${allocationSection}`}
            scroll={false}
          >
            Tubade jaotamine
          </Link>
          <Link
            aria-current={adminView === "kokkuvote" ? "page" : undefined}
            className={adminView === "kokkuvote" ? "active" : ""}
            href={`${basePath}?vaade=kokkuvote`}
            scroll={false}
          >
            Kokkuvõte
          </Link>
          <Link
            aria-current={adminView === "majutujad" ? "page" : undefined}
            className={adminView === "majutujad" ? "active" : ""}
            href={`${basePath}?vaade=majutujad`}
            scroll={false}
          >
            Majutujate nimekiri
          </Link>
          <Link
            aria-current={adminView === "sponsorid" ? "page" : undefined}
            className={adminView === "sponsorid" ? "active" : ""}
            href={`${basePath}?vaade=sponsorid`}
            scroll={false}
          >
            Sponsorite majutus
          </Link>
          <Link
            aria-current={adminView === "korraldajad" ? "page" : undefined}
            className={adminView === "korraldajad" ? "active" : ""}
            href={`${basePath}?vaade=korraldajad`}
            scroll={false}
          >
            Korraldajate majutus
          </Link>
        </nav>
      ) : null}

      {isStaff && adminView === "jaotus" ? (
        <>
          <details className="lodging-price-settings">
            <summary>
              {access.role === "admin" ? "Muuda hindu" : "Hinnad"}
            </summary>
            <section className="data-panel">
              <h2>Hinnad</h2>
              <p>
                Hind kehtib reede–pühapäev. Neljapäevast saabumisel lisandub
                50%.
              </p>
              {access.role === "admin" ? (
                <form
                  action={updateLodgingPricesAction}
                  className="lodging-price-grid"
                >
                  <input name="eventId" type="hidden" value={eventId} />
                  {lodgingPriceGroups.map((group) => (
                    <label key={group.value}>
                      {group.label}
                      <span>
                        <input
                          defaultValue={(priceMap.get(group.value) ?? 0) / 100}
                          min="0"
                          name={group.value}
                          step="0.01"
                          type="number"
                        />{" "}
                        €
                      </span>
                    </label>
                  ))}
                  <button className="primary-button" type="submit">
                    Salvesta hinnad
                  </button>
                </form>
              ) : (
                <div className="lodging-price-grid lodging-price-readonly">
                  {lodgingPriceGroups.map((group) => (
                    <div key={group.value}>
                      <strong>{group.label}</strong>
                      <span>{euro(priceMap.get(group.value) ?? 0)}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </details>

          <section className="data-panel">
            <div className="panel-heading-row lodging-allocation-heading">
              <div>
                <h2>Tubade jaotamine</h2>
                <p>
                  Hotelli ja hosteli toad määratakse ükshaaval. Maja määratakse
                  tervikuna.
                </p>
              </div>
              <nav
                aria-label="Majutuskoha tüübid"
                className="lodging-section-tabs"
              >
                {[
                  ["hotell", "Hotell"],
                  ["hostel", "Hostel"],
                  ["majad", "Majad"],
                ].map(([value, label]) => (
                  <Link
                    aria-current={
                      allocationSection === value ? "page" : undefined
                    }
                    className={allocationSection === value ? "active" : ""}
                    href={`${basePath}?vaade=jaotus&jaotis=${value}${onlyUnassigned ? "&maaramata=1" : ""}`}
                    key={value}
                    scroll={false}
                  >
                    {label}
                  </Link>
                ))}
              </nav>
            </div>
            <UnassignedRoomsFilter checked={onlyUnassigned} />
            {onlyUnassigned && allocationUnits.length === 0 ? (
              <p className="empty-state">
                Selles jaotises pole määramata tube.
              </p>
            ) : null}
            <div className="lodging-allocation-list">
              {allocationUnits.map(({ unit, bookings: unitBookings }) => {
                const unitRooms = new Map(
                  rooms
                    .filter((room) => room.unitId === unit.id)
                    .map((room) => [room.id, room]),
                );
                const roomForBooking = (
                  booking: (typeof unitBookings)[number],
                ) =>
                  booking.roomId ? unitRooms.get(booking.roomId) : undefined;
                const renderBooking = (
                  booking: (typeof unitBookings)[number],
                ) => {
                  const room = roomForBooking(booking);
                  const bookedRooms = room ? [] : bookingRooms(booking);
                  return (
                    <LodgingBookingForm
                      bookingId={booking.id}
                      description={
                        room
                          ? `${room.capacity} kohta`
                          : `${bookedRooms.length} tuba · ${bookedRooms.reduce((sum, item) => sum + item.capacity, 0)} kohta`
                      }
                      editable={access.role === "admin"}
                      eventId={eventId}
                      key={booking.id}
                      label={
                        room
                          ? lodgingRoomName(room)
                          : lodgingUnitName(unit.name)
                      }
                      organizerAssigned={booking.organizerAssigned}
                      sponsorAssigned={booking.sponsorAssigned}
                      schoolId={booking.lodgingSchoolId}
                      schools={schools}
                      total={euro(bookingTotal(booking))}
                    />
                  );
                };
                const floors = { first: [], second: [], other: [] } as Record<
                  "first" | "second" | "other",
                  typeof unitBookings
                >;
                if (unit.kind !== "house") {
                  for (const booking of unitBookings) {
                    const floor =
                      roomForBooking(booking)?.floor?.trim().toLowerCase() ??
                      "";
                    if (/^(?:i|1)(?:[. ]+korrus|\.)?$/.test(floor))
                      floors.first.push(booking);
                    else if (/^(?:ii|2)(?:[. ]+korrus|\.)?$/.test(floor))
                      floors.second.push(booking);
                    else floors.other.push(booking);
                  }
                }

                return (
                  <div className="lodging-unit-block" key={unit.id}>
                    <h3>{lodgingUnitName(unit.name)}</h3>
                    {unit.kind === "house" ? (
                      unitBookings.map(renderBooking)
                    ) : (
                      <div className="lodging-allocation-floors">
                        {(
                          [
                            ["first", "1. korrus"],
                            ["second", "2. korrus"],
                            ["other", "Muu või määramata korrus"],
                          ] as const
                        ).map(([key, title]) =>
                          key === "other" && !floors.other.length ? null : (
                            <section
                              className={
                                key === "other"
                                  ? "lodging-allocation-floor lodging-allocation-floor-other"
                                  : "lodging-allocation-floor"
                              }
                              key={key}
                            >
                              <h4>{title}</h4>
                              {floors[key].length ? (
                                floors[key].map(renderBooking)
                              ) : (
                                <p className="form-note">
                                  Sellel korrusel pole kuvatavaid tube.
                                </p>
                              )}
                            </section>
                          ),
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      ) : null}

      {isStaff && adminView === "kokkuvote" ? (
        <section className="data-panel">
          <div className="panel-heading-row">
            <h2>Kokkuvõte</h2>
            <nav
              aria-label="Filtreeri kokkuvõtet majutuse tüübi järgi"
              className="lodging-section-tabs"
            >
              {summaryKinds.map(({ value, label }) => (
                <Link
                  key={value}
                  href={`${basePath}?vaade=kokkuvote${value === "all" ? "" : "&tyyp=" + value}`}
                  aria-current={value === summaryKind ? "page" : undefined}
                  scroll={false}
                >
                  {label}
                </Link>
              ))}
            </nav>
          </div>
          <LodgingSummaryTable
            rows={summaryRows}
            storagePrefix={[
              "lodging-summary",
              access.user.id,
              eventId,
              "",
            ].join(":")}
          />
        </section>
      ) : null}

      {access.role === "representative" ||
      adminView === "majutujad" ||
      adminView === "sponsorid" ||
      adminView === "korraldajad" ? (
        <section className="data-panel lodging-rooms-panel">
          {access.role !== "representative" ? (
            <div className="panel-heading-row">
              <div>
                <h2>
                  {adminView === "korraldajad"
                    ? "Korraldajate majutus"
                    : adminView === "sponsorid"
                      ? "Sponsorite majutus"
                      : "Majutujate nimekiri"}
                </h2>
                <p>{lodgingRoomNote}</p>
              </div>
            </div>
          ) : null}
          {access.role !== "representative" && adminView === "majutujad" ? (
            <form
              action={`/haldus/uritused/${eventId}/majutus`}
              className="lodging-school-filter"
              method="get"
            >
              <input name="vaade" type="hidden" value="majutujad" />
              <label htmlFor="lodging-school-filter">Kõrgkool</label>
              <AppSelect
                defaultValue={selectedSchoolId ?? ""}
                id="lodging-school-filter"
                name="kool"
              >
                <option value="">Kõik kõrgkoolid</option>
                {schoolFilterOptions.map((school) => (
                  <option key={school.id} value={school.id}>
                    {school.name}
                  </option>
                ))}
              </AppSelect>
              <button className="secondary-button" type="submit">
                Filtreeri
              </button>
            </form>
          ) : null}
          {focusedRoomView && visibleUnitGroups.length ? (
            <nav aria-label="Vali majutuskoht" className="lodging-unit-tabs">
              {visibleUnitGroups.map(({ unit }) => (
                <Link
                  aria-current={unit.id === selectedUnitId ? "page" : undefined}
                  href={
                    access.role === "representative"
                      ? `${basePath}?majutuskoht=${unit.id}`
                      : `${basePath}?vaade=${adminView}${selectedSchoolId ? `&kool=${selectedSchoolId}` : ""}&majutuskoht=${unit.id}`
                  }
                  key={unit.id}
                >
                  {lodgingUnitName(unit.name)}
                </Link>
              ))}
              {access.role === "representative" ? (
                <strong className="lodging-school-total">
                  Majutus kokku:{" "}
                  {euro(
                    visibleBookings.reduce(
                      (sum, booking) => sum + bookingTotal(booking),
                      0,
                    ),
                  )}
                </strong>
              ) : null}
            </nav>
          ) : null}
          {displayedUnitGroups.map(
            ({ unit, bookings: unitBookings, roomCount }) => {
              return (
                <section
                  className={`lodging-unit-occupancy ${focusedRoomView ? "representative-lodging-unit" : ""}`}
                  id={`majutuskoht-${unit.id}`}
                  key={unit.id}
                >
                  {focusedRoomView ? (
                    <div className="lodging-unit-header">
                      <div>
                        <span className="eyebrow">MAJUTUSKOHT</span>
                        <h3>{lodgingUnitName(unit.name)}</h3>
                      </div>
                      <span className="lodging-unit-room-count">
                        {roomCount} tuba
                      </span>
                    </div>
                  ) : (
                    <h3>{lodgingUnitName(unit.name)}</h3>
                  )}
                  {unitBookings.flatMap((booking) =>
                    bookingRooms(booking).map((room, roomIndex) => {
                      const roomDetails = detailMap.get(room.id);
                      const roomGuests = guestMap.get(room.id) ?? {};
                      const roomBirthDates = birthDateMap.get(room.id) ?? {};
                      const roomSlots =
                        room.capacity + (roomDetails?.extraBed ? 1 : 0);
                      const roomIsFull =
                        roomSlots > 0 &&
                        Array.from({ length: roomSlots }, (_, index) =>
                          Boolean(
                            roomGuests[index + 1]?.trim() &&
                            roomBirthDates[index + 1],
                          ),
                        ).every(Boolean);
                      const roomFilledCount = Array.from(
                        { length: roomSlots },
                        (_, index) =>
                          roomGuests[index + 1]?.trim() &&
                          roomBirthDates[index + 1],
                      ).filter(Boolean).length;
                      const roomGuestNames = Array.from(
                        { length: roomSlots },
                        (_, index) => roomGuests[index + 1]?.trim(),
                      )
                        .filter(Boolean)
                        .join(", ");
                      const roomForm = (
                        <LodgingRoomForm
                          bookingId={booking.id}
                          capacity={room.capacity}
                          editable={canAdminEdit || canRepresentativeEdit}
                          eventId={eventId}
                          expanded={focusedRoomView}
                          manualSave={focusedRoomView}
                          extraBed={roomDetails?.extraBed ?? false}
                          guests={roomGuests}
                          birthDates={roomBirthDates}
                          info={roomDetails?.info ?? ""}
                          roomId={room.id}
                          wantsThursday={booking.wantsThursday}
                        />
                      );
                      if (focusedRoomView)
                        return (
                          <details
                            className={`lodging-room-card lodging-room-accordion ${roomIsFull ? "lodging-room-complete" : ""}`}
                            key={room.id}
                          >
                            <summary className="lodging-room-summary">
                              <span
                                className="lodging-room-icon"
                                aria-hidden="true"
                              >
                                <svg
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  viewBox="0 0 24 24"
                                >
                                  <path d="M3 18V9m18 9V9M3 14h18M5 14V7h14v7M7 11h4m2 0h4M3 18v2m18-2v2" />
                                </svg>
                              </span>
                              <span className="lodging-room-summary-main">
                                <strong>{lodgingRoomName(room)}</strong>
                                <small>
                                  {room.roomType} ·{" "}
                                  {roomGuestNames ? (
                                    <>{roomGuestNames}</>
                                  ) : (
                                    <span className="lodging-room-missing-guests">
                                      Ööbijad lisamata
                                    </span>
                                  )}
                                </small>
                              </span>
                              {booking.wantsThursday ||
                              booking.roomId ||
                              roomIndex === 0 ? (
                                <span className="lodging-room-summary-meta">
                                  {booking.wantsThursday ? (
                                    <span className="lodging-room-arrival">
                                      Neljapäevast
                                    </span>
                                  ) : null}
                                  {booking.roomId || roomIndex === 0 ? (
                                    <strong className="lodging-room-summary-price">
                                      {booking.roomId ? "" : "Maja kokku "}
                                      {euro(bookingTotal(booking))}
                                    </strong>
                                  ) : null}
                                </span>
                              ) : null}
                              <span
                                className={`lodging-room-occupancy ${roomIsFull ? "is-complete" : ""}`}
                              >
                                {access.role === "representative" &&
                                !roomIsFull ? (
                                  <span className="lodging-room-missing-guests">
                                    Ööbijad lisamata · {roomFilledCount}/
                                    {roomSlots}
                                  </span>
                                ) : (
                                  `${roomFilledCount}/${roomSlots}`
                                )}
                              </span>
                              <span
                                className="lodging-room-chevron"
                                aria-hidden="true"
                              >
                                ⌄
                              </span>
                            </summary>
                            <div className="lodging-room-details">
                              <p>
                                {bookingOwnerLabel(booking, schoolMap)} ·{" "}
                                {roomSlots} kohta
                                {roomDetails?.extraBed ? " · lisavoodi" : ""}
                              </p>
                              {access.role === "admin" ? (
                                <form
                                  action={setRoomExtraBedAction}
                                  className="lodging-extra-bed-form"
                                >
                                  <input
                                    name="eventId"
                                    type="hidden"
                                    value={eventId}
                                  />
                                  <input
                                    name="roomId"
                                    type="hidden"
                                    value={room.id}
                                  />
                                  <label className="checkbox-label">
                                    <input
                                      defaultChecked={
                                        roomDetails?.extraBed ?? false
                                      }
                                      name="extraBed"
                                      type="checkbox"
                                    />
                                    {booking.organizerAssigned
                                      ? "Lisavoodi (korraldajale tasuta)"
                                      : "Lisavoodi (+20 €)"}
                                  </label>
                                  <button
                                    className="secondary-button"
                                    type="submit"
                                  >
                                    Salvesta lisavoodi
                                  </button>
                                </form>
                              ) : null}
                              {roomForm}
                            </div>
                          </details>
                        );
                      return (
                        <article
                          className={`lodging-room-card ${roomIsFull ? "lodging-room-complete" : ""}`}
                          key={room.id}
                        >
                          <div className="lodging-room-heading">
                            <div>
                              <strong>
                                {focusedRoomView
                                  ? `${lodgingUnitName(unit.name)} · `
                                  : ""}
                                {lodgingRoomName(room)}
                              </strong>
                              <span>
                                {room.roomType} · {room.capacity} kohta ·{" "}
                                {bookingOwnerLabel(booking, schoolMap)}
                              </span>
                              {booking.roomId || roomIndex === 0 ? (
                                <span>
                                  {booking.roomId
                                    ? "Toa hind"
                                    : "Maja koguhind"}
                                  :{" "}
                                  <strong>{euro(bookingTotal(booking))}</strong>
                                </span>
                              ) : null}
                            </div>
                            {access.role === "admin" ? (
                              <form action={setRoomExtraBedAction}>
                                <input
                                  name="eventId"
                                  type="hidden"
                                  value={eventId}
                                />
                                <input
                                  name="roomId"
                                  type="hidden"
                                  value={room.id}
                                />
                                <label className="checkbox-label">
                                  <input
                                    defaultChecked={
                                      roomDetails?.extraBed ?? false
                                    }
                                    name="extraBed"
                                    type="checkbox"
                                  />{" "}
                                  {booking.organizerAssigned
                                    ? "Lisavoodi (korraldajale tasuta)"
                                    : "Lisavoodi (+20 €)"}
                                </label>
                                <button className="link-button" type="submit">
                                  Salvesta
                                </button>
                              </form>
                            ) : roomDetails?.extraBed ? (
                              <span className="state state-draft">
                                Lisavoodi
                              </span>
                            ) : null}
                          </div>
                          {roomForm}
                        </article>
                      );
                    }),
                  )}
                </section>
              );
            },
          )}
          {!roomListBookings.length ? (
            access.role === "representative" ? (
              <p className="lodging-assignment-notice" role="status">
                Sinu kõrgkoolile ei ole majutust määratud.
              </p>
            ) : (
              <div className="empty-state-panel">
                {adminView === "korraldajad" ? (
                  <>
                    <h3>Korraldajatele ei ole veel tube määratud</h3>
                    <p>Määra toad vahekaardil „Tubade jaotamine”.</p>
                  </>
                ) : adminView === "sponsorid" ? (
                  <>
                    <h3>Sponsoritele ei ole veel tube määratud</h3>
                    <p>Määra toad vahekaardil „Tubade jaotamine”.</p>
                  </>
                ) : selectedSchoolId ? (
                  <>
                    <h3>Valitud kõrgkoolil ei ole majutuskohti</h3>
                    <p>Vali teine kõrgkool või kuva kõik kõrgkoolid.</p>
                  </>
                ) : (
                  <>
                    <h3>Majutuskohti ei ole veel määratud</h3>
                    <p>
                      Administraator peab kõigepealt toad kõrgkoolidele jagama.
                    </p>
                  </>
                )}
              </div>
            )
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
