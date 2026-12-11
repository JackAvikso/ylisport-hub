import { and, asc, count, eq, inArray, isNotNull } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import {
  billingPayments,
  entries,
  institutions,
  lodgingBookings,
  lodgingEventPrices,
  lodgingRoomDetails,
  lodgingSchools,
  schoolCatalog,
  sports,
  type events,
} from "@/db/schema";
import { lodgingRoomName, lodgingUnitName } from "@/lodging/room-name";
import {
  getEventLodgingInventory,
  priceEventLodgingBooking,
} from "@/lodging/service";

export type BillingSportForm = "individual" | "team";

type SportLine = {
  id: string;
  name: string;
  quantity: number;
  priceCents: number | null;
  totalCents: number | null;
};

type LodgingLine = {
  id: string;
  unit: string;
  rooms: string[];
  wantsThursday: boolean;
  extraBeds: number;
  totalCents: number;
};

type SchoolBill = {
  id: string;
  name: string;
  lodging: LodgingLine[];
  individual: SportLine[];
  team: SportLine[];
  receivedCents: number;
};

export async function getBillingOverview(
  event: Pick<
    typeof events.$inferSelect,
    | "id"
    | "lodgingEnabled"
    | "individualBillingPriceCents"
    | "teamBillingPriceCents"
  >,
  schoolId?: string,
) {
  const { id: eventId } = event;
  const db = getDatabase();
  const schoolInstitutions = schoolId
    ? db
        .select({ id: institutions.id })
        .from(institutions)
        .where(
          and(
            eq(institutions.eventId, eventId),
            eq(institutions.schoolId, schoolId),
          ),
        )
    : undefined;
  const schoolLodging = schoolId
    ? db
        .select({ id: lodgingSchools.id })
        .from(lodgingSchools)
        .where(
          and(
            eq(lodgingSchools.eventId, eventId),
            eq(lodgingSchools.schoolId, schoolId),
          ),
        )
    : undefined;
  const [
    eventSports,
    registrations,
    eventInstitutions,
    lodgingSchoolRows,
    paymentRows,
    inventory,
    bookings,
    prices,
    roomDetails,
  ] = await Promise.all([
    db
      .select({
        id: sports.id,
        name: sports.name,
        form: sports.form,
        priceCents: sports.billingPriceCents,
      })
      .from(sports)
      .where(eq(sports.eventId, eventId))
      .orderBy(asc(sports.displayOrder)),
    db
      .select({
        sportId: entries.sportId,
        institutionId: entries.representedInstitutionId,
        quantity: count(),
      })
      .from(entries)
      .innerJoin(sports, eq(sports.id, entries.sportId))
      .where(
        and(
          eq(sports.eventId, eventId),
          eq(entries.status, "registered"),
          schoolInstitutions
            ? inArray(entries.representedInstitutionId, schoolInstitutions)
            : undefined,
        ),
      )
      .groupBy(entries.sportId, entries.representedInstitutionId),
    db
      .select({
        id: institutions.id,
        schoolId: institutions.schoolId,
        name: institutions.name,
      })
      .from(institutions)
      .where(
        and(
          eq(institutions.eventId, eventId),
          schoolId ? eq(institutions.schoolId, schoolId) : undefined,
        ),
      ),
    event.lodgingEnabled
      ? db
          .select({
            id: lodgingSchools.id,
            schoolId: lodgingSchools.schoolId,
            name: lodgingSchools.name,
          })
          .from(lodgingSchools)
          .where(
            and(
              eq(lodgingSchools.eventId, eventId),
              schoolId ? eq(lodgingSchools.schoolId, schoolId) : undefined,
            ),
          )
      : Promise.resolve([]),
    db
      .select({
        schoolId: billingPayments.schoolId,
        name: schoolCatalog.fullName,
        receivedCents: billingPayments.receivedCents,
      })
      .from(billingPayments)
      .innerJoin(schoolCatalog, eq(schoolCatalog.id, billingPayments.schoolId))
      .where(
        and(
          eq(billingPayments.eventId, eventId),
          schoolId ? eq(billingPayments.schoolId, schoolId) : undefined,
        ),
      ),
    event.lodgingEnabled ? getEventLodgingInventory(eventId) : null,
    event.lodgingEnabled
      ? db
          .select()
          .from(lodgingBookings)
          .where(
            and(
              eq(lodgingBookings.eventId, eventId),
              schoolLodging
                ? inArray(lodgingBookings.lodgingSchoolId, schoolLodging)
                : isNotNull(lodgingBookings.lodgingSchoolId),
            ),
          )
      : Promise.resolve([]),
    event.lodgingEnabled
      ? db
          .select()
          .from(lodgingEventPrices)
          .where(eq(lodgingEventPrices.eventId, eventId))
      : Promise.resolve([]),
    event.lodgingEnabled
      ? db
          .select()
          .from(lodgingRoomDetails)
          .where(eq(lodgingRoomDetails.eventId, eventId))
      : Promise.resolve([]),
  ]);

  const commonPrices = {
    individual: event.individualBillingPriceCents,
    team: event.teamBillingPriceCents,
  };
  const schoolBills = new Map<string, SchoolBill>();
  for (const source of [eventInstitutions, lodgingSchoolRows, paymentRows]) {
    for (const school of source) {
      if (!schoolBills.has(school.schoolId)) {
        schoolBills.set(school.schoolId, {
          id: school.schoolId,
          name: school.name,
          lodging: [],
          individual: [],
          team: [],
          receivedCents: 0,
        });
      }
    }
  }
  for (const payment of paymentRows) {
    schoolBills.get(payment.schoolId)!.receivedCents = payment.receivedCents;
  }

  const institutionsById = new Map(
    eventInstitutions.map((institution) => [institution.id, institution]),
  );
  const sportsById = new Map(eventSports.map((sport) => [sport.id, sport]));
  let registrationsWithoutSchool = 0;
  for (const registration of registrations) {
    const sport = sportsById.get(registration.sportId);
    const institution =
      registration.institutionId &&
      institutionsById.get(registration.institutionId);
    if (!sport) continue;
    if (!institution) {
      registrationsWithoutSchool += registration.quantity;
      continue;
    }
    const priceCents = commonPrices[sport.form] ?? sport.priceCents;
    schoolBills.get(institution.schoolId)![sport.form].push({
      id: sport.id,
      name: sport.name,
      quantity: registration.quantity,
      priceCents,
      totalCents:
        priceCents === null ? null : priceCents * registration.quantity,
    });
  }

  const rooms = inventory?.rooms ?? [];
  const unitsById = new Map(
    inventory?.units.map((unit) => [unit.id, unit]) ?? [],
  );
  const lodgingSchoolsById = new Map(
    lodgingSchoolRows.map((school) => [school.id, school]),
  );
  const priceMap = new Map(
    prices.map((price) => [price.priceGroup, price.priceCents]),
  );
  const extraBedRoomIds = new Set(
    roomDetails
      .filter((detail) => detail.extraBed)
      .map((detail) => detail.roomId),
  );

  for (const booking of bookings) {
    const school =
      booking.lodgingSchoolId &&
      lodgingSchoolsById.get(booking.lodgingSchoolId);
    const unit = unitsById.get(booking.unitId);
    if (!school) continue;
    const bookingRooms = rooms
      .filter((room) =>
        booking.roomId
          ? room.id === booking.roomId
          : room.unitId === booking.unitId,
      )
      .sort((a, b) =>
        a.roomNumber.localeCompare(b.roomNumber, "et", { numeric: true }),
      );
    schoolBills.get(school.schoolId)!.lodging.push({
      id: booking.id,
      unit: unit ? lodgingUnitName(unit.name) : "Majutusüksus",
      rooms: bookingRooms.map(lodgingRoomName),
      wantsThursday: booking.wantsThursday,
      extraBeds: bookingRooms.filter((room) => extraBedRoomIds.has(room.id))
        .length,
      totalCents: priceEventLodgingBooking(
        booking,
        bookingRooms,
        priceMap,
        extraBedRoomIds,
      ),
    });
  }

  return {
    commonPrices,
    eventSports,
    registrationsWithoutSchool,
    schools: [...schoolBills.values()]
      .sort((a, b) => a.name.localeCompare(b.name, "et"))
      .map((school) => {
        for (const lines of [school.individual, school.team]) {
          lines.sort((a, b) => a.name.localeCompare(b.name, "et"));
        }
        school.lodging.sort((a, b) => a.unit.localeCompare(b.unit, "et"));
        const lodgingCents = school.lodging.reduce(
          (sum, line) => sum + line.totalCents,
          0,
        );
        const individualCents = school.individual.reduce(
          (sum, line) => sum + (line.totalCents ?? 0),
          0,
        );
        const teamCents = school.team.reduce(
          (sum, line) => sum + (line.totalCents ?? 0),
          0,
        );
        const totalCents = lodgingCents + individualCents + teamCents;
        return {
          ...school,
          lodgingCents,
          individualCents,
          teamCents,
          totalCents,
          balanceCents: totalCents - school.receivedCents,
          incomplete: [...school.individual, ...school.team].some(
            (line) => line.priceCents === null,
          ),
        };
      }),
  };
}

export type BillingSchool = Awaited<
  ReturnType<typeof getBillingOverview>
>["schools"][number];
