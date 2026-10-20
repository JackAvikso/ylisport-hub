import { describe, expect, it } from "vitest";
import { registrationDeadline, sportInputSchema } from "./sport";

const base = {
  name: "Võrkpall",
  startsAt: "2026-10-10T10:00:00+03:00",
  sexMode: "separate",
  form: "team",
  teamMinSize: 2,
  teamMaxSize: 10,
  resultType: "manual_place",
  includeInPerformance: true,
  openToRepresentatives: true,
};

describe("spordiala seaded", () => {
  it("lubab Non-Stopi ainult individuaalalana ja järjestab suurema punktisumma ette", () => {
    expect(
      sportInputSchema.safeParse({ ...base, resultType: "non_stop" }).success,
    ).toBe(false);
    const parsed = sportInputSchema.parse({
      ...base,
      resultType: "non_stop",
      form: "individual",
    });
    expect(parsed.pointsDirection).toBe("descending");
    expect(parsed.timeHasSeparateStart).toBe(false);
  });
  it("nõuab võistkonna miinimumi ja lubab maksimumi kuni 50", () => {
    expect(sportInputSchema.safeParse(base).success).toBe(true);
    expect(
      sportInputSchema.safeParse({ ...base, teamMaxSize: 1 }).success,
    ).toBe(false);
    expect(
      sportInputSchema.safeParse({ ...base, teamMaxSize: 51 }).success,
    ).toBe(false);
    expect(
      sportInputSchema.safeParse({ ...base, teamMinSize: undefined }).success,
    ).toBe(false);
    expect(
      sportInputSchema.safeParse({ ...base, teamMinSize: 11 }).success,
    ).toBe(false);
    expect(
      sportInputSchema.safeParse({ ...base, teamMaxSize: 50 }).success,
    ).toBe(true);
  });

  it("peidab individuaalalal võistkonna suuruse sisemise väärtuse", () => {
    const result = sportInputSchema.parse({
      ...base,
      form: "individual",
      teamMaxSize: undefined,
      teamMinSize: undefined,
    });
    expect(result.teamMaxSize).toBeNull();
    expect(result.teamMinSize).toBeNull();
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
