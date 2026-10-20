import { describe, expect, it } from "vitest";
import { nonStopPoints, parseNonStopDistance } from "./non-stop";
import { rankResults } from "./results-ranking";

describe("Non-Stop", () => {
  it("floors each component before summing and gives zero at thresholds", () => {
    const values = {
      startCentiseconds: 12_000,
      finishCentiseconds: 20_123,
      shotPutCentimeters: 625,
      longJumpCentimeters: 488,
    };
    const result = nonStopPoints(values);
    expect(result.elapsedCentiseconds).toBe(8123);
    expect(result.run).toBe(Math.floor(1.53775 * (102 - 81.23) ** 1.81));
    expect(result.shot).toBe(Math.floor(51.39 * (6.25 - 1.5) ** 1.05));
    expect(result.jump).toBe(Math.floor(0.14354 * (488 - 220) ** 1.4));
    expect(result.total).toBe(result.run + result.shot + result.jump);
    expect(
      nonStopPoints({
        startCentiseconds: 0,
        finishCentiseconds: 10_200,
        shotPutCentimeters: 150,
        longJumpCentimeters: 220,
      }).total,
    ).toBe(0);
  });

  it("rejects incomplete or reversed clocks and over precise distances", () => {
    expect(() =>
      nonStopPoints({
        startCentiseconds: 100,
        finishCentiseconds: null,
        shotPutCentimeters: null,
        longJumpCentimeters: null,
      }),
    ).toThrow();
    expect(() =>
      nonStopPoints({
        startCentiseconds: 200,
        finishCentiseconds: 100,
        shotPutCentimeters: null,
        longJumpCentimeters: null,
      }),
    ).toThrow();
    expect(parseNonStopDistance("4,25")).toBe(425);
    expect(parseNonStopDistance("4.256")).toBeUndefined();
  });

  it("uses net time when clocks are absent and clocks when both are present", () => {
    const base = { shotPutCentimeters: null, longJumpCentimeters: null };
    expect(
      nonStopPoints({
        ...base,
        startCentiseconds: null,
        finishCentiseconds: null,
        elapsedCentiseconds: 5_234,
      }).elapsedCentiseconds,
    ).toBe(5_234);
    expect(
      nonStopPoints({
        ...base,
        startCentiseconds: 1_000,
        finishCentiseconds: 6_000,
        elapsedCentiseconds: 5_234,
      }).elapsedCentiseconds,
    ).toBe(5_000);
  });

  it("shares places for equal totals", () => {
    const rows = [100, 100, 50].map((points, index) => ({
      entryId: String(index),
      institutionId: null,
      status: "valid" as const,
      points,
      manualPlace: null,
      elapsedCentiseconds: null,
    }));
    const ranked = rankResults(
      rows,
      {
        resultType: "non_stop",
        pointsDirection: "descending",
        combinedPrimary: null,
      },
      false,
    );
    expect(ranked.map((row) => row.place)).toEqual([
      { from: 1, to: 2 },
      { from: 1, to: 2 },
      { from: 3, to: 3 },
    ]);
  });
});
