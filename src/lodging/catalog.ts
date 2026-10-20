import type { lodgingPriceGroup } from "@/db/schema";

export type LodgingPriceGroup = (typeof lodgingPriceGroup.enumValues)[number];

export const lodgingPriceGroups: Array<{
  value: LodgingPriceGroup;
  label: string;
}> = [
  { value: "hotel_single", label: "Hotelli 1-kohaline tuba" },
  { value: "hotel_double", label: "Hotelli 2-kohaline tuba" },
  { value: "hotel_quad", label: "Hotelli 4-kohaline tuba" },
  { value: "hotel_suite", label: "Hotelli 2-kohaline sviit" },
  { value: "hostel_double", label: "Hosteli 2-kohaline tuba" },
  { value: "hostel_quad", label: "Hosteli 4-kohaline tuba" },
  { value: "hostel_six", label: "Hosteli 6-kohaline tuba" },
  { value: "house", label: "Terve maja" },
];

export const lodgingPriceGroupLabel = Object.fromEntries(
  lodgingPriceGroups.map((group) => [group.value, group.label]),
) as Record<LodgingPriceGroup, string>;

export const extraBedPriceCents = 2_000;

export type CatalogUnit = {
  name: string;
  kind: "hotel" | "hostel" | "house";
  displayOrder: number;
  rooms: Array<{
    roomNumber: string;
    floor: string | null;
    roomType: string;
    capacity: number;
    priceGroup: LodgingPriceGroup;
    largeRoomNote?: boolean;
  }>;
};

function numberRange(start: number, end: number) {
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

const hotelRooms: CatalogUnit["rooms"] = numberRange(1, 62)
  .filter((roomNumber) => roomNumber !== 45)
  .map((roomNumber) => {
    const isSingle = roomNumber === 1 || roomNumber === 10;
    const isSuite = roomNumber === 60;
    const isQuad = roomNumber >= 52 && roomNumber !== 60;
    const capacity = isSingle ? 1 : isQuad ? 4 : 2;
    const priceGroup: LodgingPriceGroup = isSingle
      ? "hotel_single"
      : isSuite
        ? "hotel_suite"
        : isQuad
          ? "hotel_quad"
          : "hotel_double";
    return {
      roomNumber: String(roomNumber),
      floor:
        roomNumber <= 10 || (roomNumber >= 21 && roomNumber <= 41)
          ? "I korrus"
          : "II korrus",
      roomType: isSingle
        ? "1-kohaline tuba"
        : isSuite
          ? "2-kohaline sviit"
          : isQuad
            ? "4-kohaline tuba"
            : "2-kohaline tuba",
      capacity,
      priceGroup,
      largeRoomNote: roomNumber >= 21 && roomNumber <= 42,
    };
  });

function hostelRooms(
  numbers: number[],
  secondFloorFrom: number,
): CatalogUnit["rooms"] {
  return numbers.map((roomNumber) => {
    const isDouble = [1, 2, 11, 12, 21, 22, 31, 32].includes(roomNumber);
    const isSix = roomNumber === 34;
    return {
      roomNumber: String(roomNumber),
      floor: roomNumber >= secondFloorFrom ? "II korrus" : "I korrus",
      roomType: isDouble
        ? "2-kohaline tuba"
        : isSix
          ? "6-kohaline tuba"
          : "4-kohaline tuba",
      capacity: isDouble ? 2 : isSix ? 6 : 4,
      priceGroup: isDouble
        ? "hostel_double"
        : isSix
          ? "hostel_six"
          : "hostel_quad",
    };
  });
}

export const defaultLodgingCatalog: CatalogUnit[] = [
  {
    name: "Hotell",
    kind: "hotel",
    displayOrder: 1,
    rooms: hotelRooms,
  },
  {
    name: "Majutusmaja 1",
    kind: "hostel",
    displayOrder: 2,
    rooms: hostelRooms([...numberRange(1, 10), ...numberRange(21, 30)], 21),
  },
  {
    name: "Majutusmaja 2",
    kind: "hostel",
    displayOrder: 3,
    rooms: hostelRooms([...numberRange(11, 20), ...numberRange(31, 41)], 31),
  },
  ...numberRange(1, 5).map((houseNumber): CatalogUnit => ({
    name: `Maja ${houseNumber}`,
    kind: "house",
    displayOrder: 3 + houseNumber,
    rooms: numberRange(1, 6).map((roomNumber) => ({
      roomNumber: String(roomNumber),
      floor: null,
      roomType: "2-kohaline tuba",
      capacity: 2,
      priceGroup: "house",
    })),
  })),
];

export const defaultCatalogTotals = defaultLodgingCatalog.reduce(
  (totals, unit) => {
    totals.rooms += unit.rooms.length;
    totals.beds += unit.rooms.reduce((sum, room) => sum + room.capacity, 0);
    return totals;
  },
  { rooms: 0, beds: 0 },
);
