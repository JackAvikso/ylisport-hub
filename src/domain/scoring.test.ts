import { describe, expect, it } from "vitest";
import {
  assignPlaceRanges,
  calculatePerformanceAwards,
  formatPlace,
  PERFORMANCE_POINT_SCALE,
  validateManualPlaces,
} from "./scoring";

describe("paremuspunktide skaala", () => {
  it("kasutab kokkulepitud skaalat", () => {
    expect(PERFORMANCE_POINT_SCALE).toEqual([12, 10, 8, 7, 6, 5, 4, 3, 2, 1]);
  });
});

describe("kohtade jagamine", () => {
  it("kuvab üksikkoha ja jagatud vahemiku", () => {
    expect(formatPlace({ from: 1, to: 1 })).toBe("1.");
    expect(formatPlace({ from: 1, to: 2 })).toBe("1.–2.");
  });

  it("annab võrdsele tulemusele hõivatud kohtade vahemiku", () => {
    const values = [100, 100, 90, 80, 80, 80];
    expect(assignPlaceRanges(values, (left, right) => left === right)).toEqual([
      { from: 1, to: 2 },
      { from: 1, to: 2 },
      { from: 3, to: 3 },
      { from: 4, to: 6 },
      { from: 4, to: 6 },
      { from: 4, to: 6 },
    ]);
  });
});

describe("käsitsi määratud kohad", () => {
  it.each([[[]], [[1]], [[1, 2, 3]], [[1, 1, 3]], [[1, 2, 2, 4]]])(
    "lubab loogilise järjestuse %j",
    (places) => {
      expect(validateManualPlaces(places)).toEqual({ valid: true });
    },
  );

  it.each([[[2]], [[1, 1, 2]], [[1, 3]], [[0, 1]], [[1, 2.5]]])(
    "keelab ebaloogilise järjestuse %j",
    (places) => {
      expect(validateManualPlaces(places).valid).toBe(false);
    },
  );
});

describe("kõrgkoolide paremuspunktid", () => {
  it("annab koolile punkte üks kord ega lase koolil kohti kinni hoida", () => {
    const awards = calculatePerformanceAwards([
      { entryId: "tartu-1", institutionId: "tartu", place: { from: 1, to: 1 } },
      { entryId: "tartu-2", institutionId: "tartu", place: { from: 2, to: 2 } },
      { entryId: "tartu-3", institutionId: "tartu", place: { from: 3, to: 3 } },
      {
        entryId: "tallinn-1",
        institutionId: "tallinn",
        place: { from: 4, to: 4 },
      },
    ]);

    expect(awards).toEqual([
      {
        institutionId: "tartu",
        entryId: "tartu-1",
        schoolPlace: { from: 1, to: 1 },
        points: 12,
      },
      {
        institutionId: "tallinn",
        entryId: "tallinn-1",
        schoolPlace: { from: 2, to: 2 },
        points: 10,
      },
    ]);
  });

  it("jagab erinevate koolide viigi punktide keskmisena", () => {
    const awards = calculatePerformanceAwards([
      { entryId: "a-1", institutionId: "a", place: { from: 1, to: 2 } },
      { entryId: "b-1", institutionId: "b", place: { from: 1, to: 2 } },
      { entryId: "c-1", institutionId: "c", place: { from: 3, to: 3 } },
    ]);

    expect(
      awards.map(({ institutionId, points, schoolPlace }) => ({
        institutionId,
        points,
        schoolPlace,
      })),
    ).toEqual([
      { institutionId: "a", points: 11, schoolPlace: { from: 1, to: 2 } },
      { institutionId: "b", points: 11, schoolPlace: { from: 1, to: 2 } },
      { institutionId: "c", points: 8, schoolPlace: { from: 3, to: 3 } },
    ]);
  });

  it("säilitab kolme kooli viigis jagatud kohtade punktisumma", () => {
    const awards = calculatePerformanceAwards([
      { entryId: "a", institutionId: "a", place: { from: 1, to: 3 } },
      { entryId: "b", institutionId: "b", place: { from: 1, to: 3 } },
      { entryId: "c", institutionId: "c", place: { from: 1, to: 3 } },
    ]);
    expect(awards.map((award) => award.points)).toEqual([10, 10, 10]);
    expect(awards.reduce((sum, award) => sum + award.points, 0)).toBe(
      12 + 10 + 8,
    );
  });

  it("ei jaga punkte sama kooli võrdsete tulemuste vahel", () => {
    const awards = calculatePerformanceAwards([
      { entryId: "a-1", institutionId: "a", place: { from: 1, to: 2 } },
      { entryId: "a-2", institutionId: "a", place: { from: 1, to: 2 } },
      { entryId: "b-1", institutionId: "b", place: { from: 3, to: 3 } },
    ]);

    expect(awards).toEqual([
      {
        institutionId: "a",
        entryId: "a-1",
        schoolPlace: { from: 1, to: 1 },
        points: 12,
      },
      {
        institutionId: "b",
        entryId: "b-1",
        schoolPlace: { from: 2, to: 2 },
        points: 10,
      },
    ]);
  });

  it("annab kümnendale 1 punkti ja kõigile järgmistele vähemalt 1 punkti", () => {
    const awards = calculatePerformanceAwards(
      Array.from({ length: 12 }, (_, index) => ({
        entryId: `entry-${index + 1}`,
        institutionId: `school-${index + 1}`,
        place: { from: index + 1, to: index + 1 },
      })),
    );

    expect(awards.map((award) => award.points)).toEqual([
      12, 10, 8, 7, 6, 5, 4, 3, 2, 1, 1, 1,
    ]);
  });
});
