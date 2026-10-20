import { describe, expect, it } from "vitest";
import { defaultCatalogTotals, defaultLodgingCatalog } from "./catalog";
import { effectiveBookingPrice } from "./service";

describe("majutuse alusnimekiri", () => {
  it("sisaldab 132 kasutatavat tuba ja 350 põhikohta", () => {
    expect(defaultCatalogTotals).toEqual({ rooms: 132, beds: 350 });
  });

  it("jätab hotelli toa 45 välja ja määrab toa 60 sviidiks", () => {
    const hotel = defaultLodgingCatalog.find((unit) => unit.name === "Hotell")!;
    expect(hotel.rooms.some((room) => room.roomNumber === "45")).toBe(false);
    expect(hotel.rooms.find((room) => room.roomNumber === "60")).toMatchObject({
      capacity: 2,
      priceGroup: "hotel_suite",
    });
  });

  it("määrab hosteli toa 34 kuuekohaliseks", () => {
    const hostel = defaultLodgingCatalog.find(
      (unit) => unit.name === "Majutusmaja 2",
    )!;
    expect(hostel.rooms.find((room) => room.roomNumber === "34")).toMatchObject(
      {
        capacity: 6,
        priceGroup: "hostel_six",
      },
    );
  });
});

describe("majutuse hind", () => {
  it("lisab neljapäevast saabumisel poole kahe öö hinnast", () => {
    expect(
      effectiveBookingPrice({
        priceOverrideCents: null,
        groupPriceCents: 10_000,
        wantsThursday: true,
      }),
    ).toBe(15_000);
  });

  it("kasutab toa erihinda hinnagrupi asemel", () => {
    expect(
      effectiveBookingPrice({
        priceOverrideCents: 8_000,
        groupPriceCents: 10_000,
        wantsThursday: false,
      }),
    ).toBe(8_000);
  });

  it("näitab korraldajale määratud majutuse tasuks alati 0 €", () => {
    expect(
      effectiveBookingPrice({
        priceOverrideCents: 8_000,
        groupPriceCents: 10_000,
        wantsThursday: true,
        organizerAssigned: true,
        extraBedCents: 2_000,
      }),
    ).toBe(0);
  });

  it("arvestab teiste majutujate lisavoodi hinna edasi", () => {
    expect(
      effectiveBookingPrice({
        priceOverrideCents: null,
        groupPriceCents: 10_000,
        wantsThursday: false,
        extraBedCents: 2_000,
      }),
    ).toBe(12_000);
  });
});
