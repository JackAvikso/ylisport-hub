import { describe, expect, it } from "vitest";
import { adaptSportResult } from "./sport-settings-change";
import { checkSportRegistration } from "./sport-registration-check";
import { sportInputSchema } from "./sport";
import type { results } from "@/db/schema";
const settings = sportInputSchema.parse({
  name: "Test",
  startsAt: new Date(),
  form: "team",
  teamMinSize: 2,
  teamMaxSize: 5,
  resultType: "time",
  sexMode: "mixed",
});
const row = {
  id: "r",
  entryId: "e",
  status: "valid",
  points: null,
  pointSegments: null,
  manualPlace: null,
  startCentiseconds: 100,
  finishCentiseconds: 600,
  elapsedCentiseconds: 500,
  shotPutCentimeters: null,
  longJumpCentimeters: null,
  finalQualified: false,
  finalResult: null,
} as typeof results.$inferSelect;
describe("ala seadistuste muutmine", () => {
  it("säilitab kestuse stardi/lõpuaja muutmisel lõpuaegadeks", () => {
    const result = adaptSportResult(
      { ...settings, timeHasSeparateStart: true },
      settings,
      row,
    );
    expect(result.destructive).toBe(false);
    expect(result.values.finishCentiseconds).toBe(500);
    expect(result.values.elapsedCentiseconds).toBe(500);
  });
  it("ei mõtle kestusest stardiaega välja", () => {
    const result = adaptSportResult(
      settings,
      { ...settings, timeHasSeparateStart: true },
      { ...row, startCentiseconds: null },
    );
    expect(result.destructive).toBe(true);
    expect(result.values.elapsedCentiseconds).toBeNull();
    expect(result.values.status).toBe("missing");
  });
  it("aja muutmine käsitsi kohtadeks vajab kinnitust", () => {
    const result = adaptSportResult(
      settings,
      { ...settings, resultType: "manual_place" },
      row,
    );
    expect(result.destructive).toBe(true);
    expect(result.values.manualPlace).toBeNull();
  });
  it("kombineeritud tulemusest jäävad punktid alles", () => {
    const result = adaptSportResult(
      { ...settings, resultType: "points_and_time" },
      { ...settings, resultType: "points" },
      { ...row, points: "12" },
    );
    expect(result.values.points).toBe("12");
    expect(result.values.status).toBe("valid");
    expect(result.destructive).toBe(true);
  });
  it("finaali eemaldamine jätab eelvooru alles", () => {
    const result = adaptSportResult(
      { ...settings, hasFinalRound: true },
      settings,
      {
        ...row,
        finalQualified: true,
        finalResult: {
          status: "valid",
          points: null,
          manualPlace: null,
          elapsedCentiseconds: 450,
        },
      },
    );
    expect(result.destructive).toBe(true);
    expect(result.values.elapsedCentiseconds).toBe(500);
    expect(result.values.finalResult).toBeNull();
  });
  it("finaali lisamine ei muuda eelvooru tulemust", () => {
    const result = adaptSportResult(
      settings,
      { ...settings, hasFinalRound: true },
      row,
    );
    expect(result.destructive).toBe(false);
    expect(result.values.elapsedCentiseconds).toBe(500);
  });
  it("vahetulemuste lisamisel ei jaota punktisummat oletuslikult", () => {
    const result = adaptSportResult(
      { ...settings, resultType: "points" },
      { ...settings, resultType: "points", pointsSegmentsCount: 3 },
      {
        ...row,
        points: "12",
        startCentiseconds: null,
        finishCentiseconds: null,
        elapsedCentiseconds: null,
      },
    );
    expect(result.destructive).toBe(true);
    expect(result.values.points).toBeNull();
  });
  it("leiab tiimi suuruse ja naiste miinimumi konfliktid", () => {
    const check = checkSportRegistration(
      { ...settings, teamMinSize: 3, teamMinWomen: 1 },
      [
        { sex: "M", institutionId: "school" },
        { sex: "M", institutionId: "school" },
      ],
      "school",
    );
    expect(check.problems).toHaveLength(2);
  });
  it("ei määra segakoosseisule meeste või naiste kategooriat", () => {
    const check = checkSportRegistration(
      { ...settings, sexMode: "separate" },
      [
        { sex: "M", institutionId: "s" },
        { sex: "N", institutionId: "s" },
      ],
      "s",
    );
    expect(check.category).toBeNull();
    expect(check.problems).toHaveLength(1);
  });
});
