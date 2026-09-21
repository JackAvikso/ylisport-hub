import { describe, expect, it } from "vitest";
import { registrationDeadline, sportInputSchema } from "./sport";

const base = {
  name: "Võrkpall",
  startsAt: "2026-10-10T10:00:00+03:00",
  sexMode: "separate",
  form: "team",
  teamMaxSize: 10,
  resultType: "manual_place",
  includeInPerformance: true,
  openToRepresentatives: true,
};

describe("spordiala seaded", () => {
  it("lubab võistkonnale maksimumi 2–10", () => {
    expect(sportInputSchema.safeParse(base).success).toBe(true);
    expect(
      sportInputSchema.safeParse({ ...base, teamMaxSize: 1 }).success,
    ).toBe(false);
    expect(
      sportInputSchema.safeParse({ ...base, teamMaxSize: 11 }).success,
    ).toBe(false);
  });

  it("peidab individuaalalal võistkonna suuruse sisemise väärtuse", () => {
    const result = sportInputSchema.parse({
      ...base,
      form: "individual",
      teamMaxSize: undefined,
    });
    expect(result.teamMaxSize).toBeNull();
  });

  it("nõuab punktialal järjestussuunda", () => {
    expect(
      sportInputSchema.safeParse({
        ...base,
        resultType: "points",
        pointsDirection: undefined,
      }).success,
    ).toBe(false);
    expect(
      sportInputSchema.safeParse({
        ...base,
        resultType: "points",
        pointsDirection: "descending",
      }).success,
    ).toBe(true);
  });

  it("nõuab tulemus + aeg alal esmast näitajat", () => {
    expect(
      sportInputSchema.safeParse({
        ...base,
        resultType: "points_and_time",
        pointsDirection: "descending",
      }).success,
    ).toBe(false);
    expect(
      sportInputSchema.safeParse({
        ...base,
        resultType: "points_and_time",
        pointsDirection: "descending",
        combinedPrimary: "points",
      }).success,
    ).toBe(true);
  });

  it("arvutab registreerimistähtaja 15 minutit enne algust", () => {
    const start = new Date("2026-10-10T10:00:00+03:00");
    expect(registrationDeadline(start).toISOString()).toBe(
      "2026-10-10T06:45:00.000Z",
    );
  });

  it("arvutab spordiala seadistatud registreerimistähtaja", () => {
    const start = new Date("2026-10-10T10:00:00+03:00");
    expect(registrationDeadline(start, 90).toISOString()).toBe(
      "2026-10-10T05:30:00.000Z",
    );
  });
});
