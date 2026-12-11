import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ExcelJS from "exceljs";
import { describe, expect, it, vi } from "vitest";
import {
  PublicResultTable,
  finalRoundLabel,
  resultText,
} from "@/components/public-result-table";
import { createSportXlsx, createSportPdf } from "@/exports/sport-export";
import { rankResults } from "@/domain/results-ranking";
import { validateSportForFinalization, type SportResultData } from "./service";
vi.stubGlobal("React", React);
function fixture(): NonNullable<SportResultData> {
  const sport = {
    hasFinalRound: true,
    resultType: "time",
    pointsDirection: null,
    combinedPrimary: null,
    sexMode: "mixed",
    form: "team",
    includeInPerformance: true,
    name: "Sprint",
    pointsSegmentsCount: null,
  } as const;
  const rows = [
    {
      entry: {
        id: "a",
        teamName: "Tiim A",
        representedInstitutionId: "school",
        category: "mixed",
        status: "valid",
        registrationWarningCodes: [],
      },
      result: {
        status: "valid",
        points: null,
        manualPlace: null,
        elapsedCentiseconds: 100,
        finalQualified: true,
        finalResult: null,
      },
      representedInstitutionName: "Kool",
    },
  ];
  const ranked = rankResults(
    rows.map((row) => ({
      entryId: row.entry.id,
      institutionId: "school",
      ...row.result,
      status: "valid" as const,
    })),
    sport,
    true,
  );
  return {
    sport,
    rows,
    members: [
      {
        entryId: "a",
        participantId: "p",
        externalId: "1",
        fullName: "Mari Maasik",
        sex: "N",
        institutionName: "Kool",
      },
    ],
    rankedByCategory: { mixed: ranked, M: [], N: [] },
  } as unknown as NonNullable<SportResultData>;
}
describe("final round output and validation", () => {
  it("shows Finaali beside the team and preserves matching table columns", () => {
    const data = fixture();
    const html = renderToStaticMarkup(
      React.createElement(PublicResultTable, { data }),
    );
    expect(html).toContain(
      'Tiim A<span class="final-round-label">Finaali</span>',
    );
    expect(html).toContain("Eelvooru tulemus");
    expect(html).toContain("<th>Finaali tulemus</th>");
    expect(html).toContain("Ootab finaalitulemust");
    expect((html.match(/<th>/g) ?? []).length).toBe(
      (html.match(/<td(?:>| )/g) ?? []).length,
    );
  });
  it("requires a final result or an explicit absence before finalization", () => {
    const data = fixture();
    data.members[0].institutionId = "school";
    data.members.push({
      ...data.members[0],
      participantId: "p2",
      externalId: "2",
      fullName: "Teine liige",
    });
    expect(validateSportForFinalization(data).join(" ")).toContain(
      "finaalitulemus",
    );
    data.rows[0].result.finalResult = {
      status: "dns",
      points: null,
      manualPlace: null,
      elapsedCentiseconds: null,
    };
    expect(validateSportForFinalization(data)).toEqual([]);
    expect(finalRoundLabel(data, "a")).toBe("Ei osalenud finaalis");
  });
  it("exports preliminary and final values separately", async () => {
    const data = fixture();
    data.rows[0].result.finalResult = {
      status: "valid",
      points: null,
      manualPlace: null,
      elapsedCentiseconds: 200,
    };
    data.rankedByCategory.mixed[0].finalResult =
      data.rows[0].result.finalResult;
    expect(resultText(data, "a", "ranked")).toBe("0:02,00");
    expect(resultText(data, "a", "ranked", true)).toBe("0:01,00");
    const buffer = await createSportXlsx(data, {
      name: "Test",
      location: null,
    });
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(buffer);
    const sheet = book.worksheets[0];
    expect(sheet.getRow(4).values).toContain("Eelvooru tulemus");
    expect(sheet.getRow(5).values).toContain("0:01,00");
    expect(sheet.getRow(5).values).toContain("0:02,00");
    expect(
      (
        await createSportPdf(
          data,
          { name: "Test", location: null },
          "Esialgsed",
        )
      ).byteLength,
    ).toBeGreaterThan(0);
  });
});
