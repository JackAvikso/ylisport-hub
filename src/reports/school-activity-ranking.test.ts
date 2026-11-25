import { describe, expect, it } from "vitest";
import {
  buildSchoolActivityRanking,
  formatSchoolActivityPlace,
} from "./school-activity-ranking";

describe("school activity ranking", () => {
  it("ranks by participations per participant and separates schools below the minimum", () => {
    const rows = [
      {
        institutionId: "a",
        institutionName: "A",
        place: "1.",
        total: 36,
        cells: {},
      },
      {
        institutionId: "b",
        institutionName: "B",
        place: "2.",
        total: 13,
        cells: {},
      },
      {
        institutionId: "c",
        institutionName: "C",
        place: "3.",
        total: 20,
        cells: {},
      },
    ];
    const result = buildSchoolActivityRanking(
      rows,
      { a: 40, b: 23, c: 50 },
      25,
    );
    expect(
      result.included.map((row) => [row.institutionId, row.place]),
    ).toEqual([
      ["a", 1],
      ["c", 2],
    ]);
    expect(result.included[0].activity).toBe(0.9);
    expect(result.included.map((row) => row.points)).toEqual([24, 20]);
    expect(result.outside.map((row) => row.institutionId)).toEqual(["b"]);
    expect(result.outside[0].points).toBe(2);
  });

  it("handles schools without participants", () => {
    const result = buildSchoolActivityRanking(
      [
        {
          institutionId: "a",
          institutionName: "A",
          place: "1.",
          total: 0,
          cells: {},
        },
      ],
      {},
      1,
    );
    expect(result.outside[0].activity).toBe(0);
  });

  it("gives equal activity ratios the same place and points", () => {
    const result = buildSchoolActivityRanking(
      [
        {
          institutionId: "a",
          institutionName: "A",
          place: "",
          total: 20,
          cells: {},
        },
        {
          institutionId: "b",
          institutionName: "B",
          place: "",
          total: 10,
          cells: {},
        },
      ],
      { a: 40, b: 20 },
      1,
    );
    expect(result.included.map((row) => [row.place, row.points])).toEqual([
      [1, 22],
      [1, 22],
    ]);
  });
});

it.each([12, 24, 36])("averages occupied places at %ip", (coefficient) => {
  const rows = ["a", "b", "c"].map((institutionId) => ({
    institutionId,
    institutionName: institutionId,
    total: institutionId === "c" ? 1 : 2,
    place: "",
    cells: {},
  }));
  const result = buildSchoolActivityRanking(
    rows,
    { a: 1, b: 1, c: 1 },
    0,
    coefficient,
  );
  expect(result.included.map((row) => row.points)).toEqual(
    [11, 11, 8].map((points) => (points * coefficient) / 12),
  );
});

it("displays the full tied place range and the next unoccupied place", () => {
  const rows = ["a", "b", "c"].map((institutionId) => ({
    institutionId,
    institutionName: institutionId,
    total: institutionId === "c" ? 1 : 2,
    place: "",
    cells: {},
  }));
  const result = buildSchoolActivityRanking(rows, { a: 1, b: 1, c: 1 }, 0);
  expect(result.included.map(formatSchoolActivityPlace)).toEqual([
    "1.–2.",
    "1.–2.",
    "3.",
  ]);
  expect(result.included.map((row) => row.points)).toEqual([22, 22, 16]);
});
