import ExcelJS from "exceljs";
import { expect, it } from "vitest";
import { createRepresentativeResultsXlsx } from "./representative-results-export";

it("exports each sport separately, with place first and team column only for teams", async () => {
  const common = {
    entryId: "e",
    category: "Mehed",
    teamName: "",
    participants: "Test",
    place: "1.",
    result: "12",
    resultNumeric: 12,
    publication: "Lõplik" as const,
    pointSegments: [],
  };
  const file = await createRepresentativeResultsXlsx({
    eventName: "Test",
    institutionName: "Tartu Ülikool",
    rows: [
      { ...common, sportId: "1", sportName: "A/B", sportForm: "individual" },
      {
        ...common,
        sportId: "2",
        sportName: "A:B",
        sportForm: "team",
        teamName: "Tiim",
      },
    ],
  });
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(file);
  expect(book.worksheets).toHaveLength(2);
  const [individual, team] = book.worksheets;
  expect(individual.name).not.toBe(team.name);
  for (const sheet of book.worksheets) {
    expect(sheet.getCell("A3").value).toBe("Koht");
    expect(sheet.getCell("A4").value).toBe("1.");
  }
  expect(individual.getRow(3).values).not.toContain("Võistkond");
  expect(team.getRow(3).values).toContain("Võistkond");
  expect(team.getCell("C4").value).toBe("Tiim");
});
