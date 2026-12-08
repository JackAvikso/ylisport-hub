import { describe, expect, it } from "vitest";
import {
  calculateElapsed,
  formatCentiseconds,
  formatPerformancePoints,
  rankResults,
  timePartsToCentiseconds,
} from "./results-ranking";

const candidate = (
  entryId: string,
  points: number | null,
  time: number | null,
  status: "missing" | "valid" | "dsq" | "dns" = "valid",
  institutionId = entryId,
) => ({
  entryId,
  institutionId,
  status,
  points,
  manualPlace: null,
  elapsedCentiseconds: time,
});

describe("results ranking", () => {
  it("doubles the school awards of each marked rector after ranking", () => {
    const candidates = [
      { ...candidate("winner", null, null), combinedValues: [10, 10] },
      {
        ...candidate("rector-a", null, null),
        combinedValues: [8, 8],
        isRector: true,
      },
      {
        ...candidate("rector-b", null, null),
        combinedValues: [7, 7],
        isRector: true,
      },
    ];
    const config = {
      resultType: "combined_stages",
      pointsDirection: null,
      combinedPrimary: null,
      combinedStages: [
        { kind: "points", direction: "descending" },
        { kind: "points", direction: "descending" },
      ],
    } as const;
    const rankingConfig = {
      ...config,
      combinedStages: [...config.combinedStages],
    };
    const standard = rankResults(candidates, rankingConfig, true);
    const bonus = rankResults(
      candidates,
      { ...rankingConfig, allowRectorDoublePoints: true },
      true,
    );
    expect(
      bonus.map(({ place, combinedScore }) => ({ place, combinedScore })),
    ).toEqual(
      standard.map(({ place, combinedScore }) => ({ place, combinedScore })),
    );
    expect(standard.map(({ performancePoints }) => performancePoints)).toEqual([
      12, 10, 8,
    ]);
    expect(bonus.map(({ performancePoints }) => performancePoints)).toEqual([
      12, 20, 16,
    ]);
    expect(formatPerformancePoints(bonus[1])).toBe("20 p · Rektor");
    expect(
      rankResults(
        candidates,
        { ...rankingConfig, allowRectorDoublePoints: true },
        false,
      ).every(({ performancePoints }) => performancePoints === null),
    ).toBe(true);
  });

  it("ranks descending points and shares exact ties", () => {
    const rows = rankResults(
      [
        candidate("a", 10, null),
        candidate("b", 10, null),
        candidate("c", 8, null),
      ],
      {
        resultType: "points",
        pointsDirection: "descending",
        combinedPrimary: null,
      },
      false,
    );
    expect(rows.map((row) => row.place)).toEqual([
      { from: 1, to: 2 },
      { from: 1, to: 2 },
      { from: 3, to: 3 },
    ]);
  });

  it("uses time to break a points-first combined tie", () => {
    const rows = rankResults(
      [candidate("slow", 10, 200), candidate("fast", 10, 100)],
      {
        resultType: "points_and_time",
        pointsDirection: "descending",
        combinedPrimary: "points",
      },
      false,
    );
    expect(rows.map((row) => row.entryId)).toEqual(["fast", "slow"]);
  });

  it("uses points to break a time-first combined tie", () => {
    const rows = rankResults(
      [candidate("low", 8, 100), candidate("high", 10, 100)],
      {
        resultType: "points_and_time",
        pointsDirection: "descending",
        combinedPrimary: "time",
      },
      false,
    );
    expect(rows.map((row) => row.entryId)).toEqual(["high", "low"]);
  });

  it("is invariant to input order when ranking keys differ", () => {
    const input = [
      candidate("a", 12, null),
      candidate("b", 5, null),
      candidate("c", 9, null),
      candidate("d", 7, null),
    ];
    const config = {
      resultType: "points" as const,
      pointsDirection: "descending" as const,
      combinedPrimary: null,
    };
    const expected = rankResults(input, config, true).map((row) => ({
      id: row.entryId,
      place: row.place,
      points: row.performancePoints,
    }));
    for (const permutation of [
      [...input].reverse(),
      [input[2], input[0], input[3], input[1]],
      [input[1], input[3], input[0], input[2]],
    ]) {
      expect(
        rankResults(permutation, config, true).map((row) => ({
          id: row.entryId,
          place: row.place,
          points: row.performancePoints,
        })),
      ).toEqual(expected);
    }
  });

  it("places incomplete, DSQ and DNS after ranked rows in that order", () => {
    const rows = rankResults(
      [
        candidate("dns", null, null, "dns"),
        candidate("missing", null, null, "missing"),
        candidate("ok", 4, null),
        candidate("dsq", null, null, "dsq"),
      ],
      {
        resultType: "points",
        pointsDirection: "descending",
        combinedPrimary: null,
      },
      false,
    );
    expect(rows.map((row) => row.entryId)).toEqual([
      "ok",
      "missing",
      "dsq",
      "dns",
    ]);
  });

  it("awards school points only to the best entry per school", () => {
    const rows = rankResults(
      [
        candidate("a1", 10, null, "valid", "a"),
        candidate("a2", 9, null, "valid", "a"),
        candidate("b1", 8, null, "valid", "b"),
      ],
      {
        resultType: "points",
        pointsDirection: "descending",
        combinedPrimary: null,
      },
      true,
    );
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

describe("manual shared places", () => {
  const config = {
    resultType: "manual_place" as const,
    pointsDirection: null,
    combinedPrimary: null,
  };
  it("preserves entered places when earlier results are still missing", () => {
    const rows = rankResults(
      [15, 18, 15, 15].map((manualPlace, index) => ({
        ...candidate(String(index), null, null),
        manualPlace,
      })),
      config,
      false,
    );
    expect(rows.map((row) => row.place)).toEqual([
      { from: 15, to: 17 },
      { from: 15, to: 17 },
      { from: 15, to: 17 },
      { from: 18, to: 18 },
    ]);
  });
  it("does not count DNS or missing entries in a shared place", () => {
    const rows = rankResults(
      [
        { ...candidate("a", null, null), manualPlace: 15 },
        { ...candidate("b", null, null), manualPlace: 15 },
        { ...candidate("dns", null, null, "dns"), manualPlace: 15 },
        candidate("missing", null, null, "missing"),
      ],
      config,
      false,
    );
    expect(rows.map((row) => row.place)).toEqual([
      { from: 15, to: 16 },
      { from: 15, to: 16 },
      null,
      null,
    ]);
  });
});

describe("preliminary and final rounds", () => {
  const config = {
    resultType: "time" as const,
    pointsDirection: null,
    combinedPrimary: null,
    hasFinalRound: true,
  };
  const finalist = (id: string, preliminary: number, final: number | null) => ({
    ...candidate(id, null, preliminary),
    finalQualified: true,
    finalResult:
      final == null
        ? null
        : {
            status: "valid" as const,
            points: null,
            manualPlace: null,
            elapsedCentiseconds: final,
          },
  });
  it("keeps preliminary order until every finalist has a result or absence", () => {
    const rows = rankResults(
      [
        finalist("a", 100, 900),
        finalist("b", 200, null),
        candidate("c", null, 150),
      ],
      config,
      true,
    );
    expect(rows.map((row) => row.entryId)).toEqual(["a", "c", "b"]);
  });
  it("places finalists first and interleaves absent finalists with other preliminary results", () => {
    const rows = rankResults(
      [
        finalist("a", 100, 900),
        finalist("b", 200, 800),
        candidate("c", null, 120),
        {
          ...finalist("absent", 110, null),
          finalResult: {
            status: "dns" as const,
            points: null,
            manualPlace: null,
            elapsedCentiseconds: null,
          },
        },
      ],
      config,
      true,
    );
    expect(rows.map((row) => row.entryId)).toEqual(["b", "a", "absent", "c"]);
    expect(rows.map((row) => row.place?.from)).toEqual([1, 2, 3, 4]);
    expect(rows[0].elapsedCentiseconds).toBe(200);
    expect(rows[0].performancePoints).toBeGreaterThan(
      rows[1].performancePoints!,
    );
  });
  it("shares final ties without tying a preliminary result to a final result", () => {
    const rows = rankResults(
      [
        finalist("a", 100, 200),
        finalist("b", 110, 200),
        candidate("c", null, 200),
      ],
      config,
      false,
    );
    expect(rows.map((row) => row.place)).toEqual([
      { from: 1, to: 2 },
      { from: 1, to: 2 },
      { from: 3, to: 3 },
    ]);
  });
  it("handles points, combined results, and manually entered final places", () => {
    for (const resultType of [
      "points",
      "points_and_time",
      "manual_place",
    ] as const) {
      const rows = rankResults(
        [
          {
            ...candidate("a", 100, 100),
            manualPlace: 1,
            finalQualified: true,
            finalResult: {
              status: "valid",
              points: 10,
              manualPlace: 2,
              elapsedCentiseconds: 200,
            },
          },
          {
            ...candidate("b", 90, 110),
            manualPlace: 2,
            finalQualified: true,
            finalResult: {
              status: "valid",
              points: 20,
              manualPlace: 1,
              elapsedCentiseconds: 100,
            },
          },
          { ...candidate("c", 95, 105), manualPlace: 3 },
        ],
        {
          ...config,
          resultType,
          pointsDirection: "descending",
          combinedPrimary: "points",
        },
        false,
      );
      expect(rows.map((row) => row.entryId)).toEqual(["b", "a", "c"]);
      expect(rows.map((row) => row.place?.from)).toEqual([1, 2, 3]);
    }
  });
  it("keeps ordinary sports unchanged and handles all finalists absent", () => {
    const rows = [finalist("a", 100, 900), candidate("b", null, 200)];
    expect(
      rankResults(rows, { ...config, hasFinalRound: false }, false).map(
        (row) => row.entryId,
      ),
    ).toEqual(["a", "b"]);
    const absent = {
      ...finalist("a", 100, null),
      finalResult: {
        status: "dns" as const,
        points: null,
        manualPlace: null,
        elapsedCentiseconds: null,
      },
    };
    expect(
      rankResults([candidate("b", null, 200), absent], config, false).map(
        (row) => row.entryId,
      ),
    ).toEqual(["a", "b"]);
  });
});
