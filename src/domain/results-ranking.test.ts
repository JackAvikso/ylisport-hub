import { describe, expect, it } from "vitest";
import { calculateElapsed, formatCentiseconds, rankResults, timePartsToCentiseconds } from "./results-ranking";

const candidate = (entryId: string, points: number | null, time: number | null, status: "missing" | "valid" | "dsq" | "dns" = "valid", institutionId = entryId) => ({ entryId, institutionId, status, points, manualPlace: null, elapsedCentiseconds: time });

describe("results ranking", () => {
  it("ranks descending points and shares exact ties", () => {
    const rows = rankResults([candidate("a", 10, null), candidate("b", 10, null), candidate("c", 8, null)], { resultType: "points", pointsDirection: "descending", combinedPrimary: null }, false);
    expect(rows.map((row) => row.place)).toEqual([{ from: 1, to: 2 }, { from: 1, to: 2 }, { from: 3, to: 3 }]);
  });

  it("uses time to break a points-first combined tie", () => {
    const rows = rankResults([candidate("slow", 10, 200), candidate("fast", 10, 100)], { resultType: "points_and_time", pointsDirection: "descending", combinedPrimary: "points" }, false);
    expect(rows.map((row) => row.entryId)).toEqual(["fast", "slow"]);
  });

  it("places incomplete, DSQ and DNS after ranked rows in that order", () => {
    const rows = rankResults([candidate("dns", null, null, "dns"), candidate("missing", null, null, "missing"), candidate("ok", 4, null), candidate("dsq", null, null, "dsq")], { resultType: "points", pointsDirection: "descending", combinedPrimary: null }, false);
    expect(rows.map((row) => row.entryId)).toEqual(["ok", "missing", "dsq", "dns"]);
  });

  it("awards school points only to the best entry per school", () => {
    const rows = rankResults([candidate("a1", 10, null, "valid", "a"), candidate("a2", 9, null, "valid", "a"), candidate("b1", 8, null, "valid", "b")], { resultType: "points", pointsDirection: "descending", combinedPrimary: null }, true);
    expect(rows.map((row) => row.performancePoints)).toEqual([12, null, 10]);
  });

  it("calculates and formats elapsed centiseconds", () => {
    expect(calculateElapsed(100, 350, true)).toBe(250);
    expect(calculateElapsed(400, 350, true)).toBeNull();
    expect(formatCentiseconds(6_234)).toBe("1:02,34");
    expect(timePartsToCentiseconds(1, 2, 3.45)).toBe(372_345);
    expect(timePartsToCentiseconds(0, 60, 0)).toBeNull();
  });
});
