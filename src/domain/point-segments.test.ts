import { describe, expect, it } from "vitest";
import { parsePointSegments } from "./point-segments";
import { rankResults } from "./results-ranking";

describe("vahetulemuste summa", () => {
  it("summeerib iga tulemuse nelja komakoha täpsusega", () => {
    expect(parsePointSegments(["0.1", "0.2", "3"])).toEqual({
      segments: ["0.1", "0.2", "3"],
      total: "3.3000",
      complete: true,
    });
  });
  it("näitab pooleliolevat summat, kuid ei märgi tulemust täielikuks", () => {
    expect(parsePointSegments(["2", "", "3"])?.complete).toBe(false);
    expect(parsePointSegments(["2", "", "3"])?.total).toBe("5.0000");
  });
  it("lükkab vigase vahetulemuse tagasi", () => {
    expect(parsePointSegments(["2.12345", "1"])).toBeNull();
  });
  it("järjestab väiksema summa võitjaks, kui punktisuund on kasvav", () => {
    const low = parsePointSegments(["2", "3"])!;
    const high = parsePointSegments(["3", "4"])!;
    const candidates = [
      {
        entryId: "high",
        institutionId: "a",
        status: "valid" as const,
        points: Number(high.total),
        manualPlace: null,
        elapsedCentiseconds: null,
      },
      {
        entryId: "low",
        institutionId: "b",
        status: "valid" as const,
        points: Number(low.total),
        manualPlace: null,
        elapsedCentiseconds: null,
      },
    ];
    expect(
      rankResults(
        candidates,
        {
          resultType: "points",
          pointsDirection: "ascending",
          combinedPrimary: null,
        },
        false,
      )[0].entryId,
    ).toBe("low");
  });
});
