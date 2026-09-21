import { describe, expect, it } from "vitest";
import { eventInputSchema, normalizePublicSlug } from "./event";

describe("ürituse andmed", () => {
  it("normaliseerib eestikeelse nime avalikuks aadressiks", () => {
    expect(normalizePublicSlug("Eesti Üliõpilaste Meistrivõistlused 2026")).toBe(
      "eesti-uliopilaste-meistrivoistlused-2026",
    );
  });

  it("lubab korrektse kuupäevavahemiku", () => {
    expect(
      eventInputSchema.safeParse({
        name: "Üliõpilasmängud",
        publicSlug: "uliopilasmangud-2026",
        startsAt: "2026-10-10T08:00:00+03:00",
        endsAt: "2026-10-11T18:00:00+03:00",
      }).success,
    ).toBe(true);
  });

  it("keelab lõpu enne algust", () => {
    expect(
      eventInputSchema.safeParse({
        name: "Üliõpilasmängud",
        publicSlug: "uliopilasmangud-2026",
        startsAt: "2026-10-11T18:00:00+03:00",
        endsAt: "2026-10-10T08:00:00+03:00",
      }).success,
    ).toBe(false);
  });
});

