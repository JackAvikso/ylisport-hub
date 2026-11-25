import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import {
  availableTeamName,
  parseTeamImport,
  teamImportHeaders,
} from "./team-import";

async function workbook(
  rows: string[][],
  headers: string[] = teamImportHeaders,
) {
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("Tiimid");
  sheet.addRow(headers);
  rows.forEach((row) => sheet.addRow(row));
  return book.xlsx.writeBuffer();
}

describe("võistkondade Exceli import", () => {
  it("annab korduvale nimele eristatava asendusnime", () => {
    const used = new Set(["kotkad", "võistkonna nimi kasutusel"]);
    expect(availableTeamName("Kotkad", used)).toEqual({
      name: "Võistkonna nimi kasutusel 2",
      renamed: true,
    });
    expect(availableTeamName("Karud", used)).toEqual({
      name: "Karud",
      renamed: false,
    });
  });
  it("loeb mitu kõrgkooli ja spordiala", async () => {
    const rows = await parseTeamImport(
      await workbook([
        ["001", "Mari Maasik", "TÜ", "n", "Korvpall", "Kotkad"],
        ["002", "Mati Mets", "TTÜ", "M", "Jalgpall", "Kotkad"],
      ]),
    );
    expect(rows).toMatchObject([
      {
        externalId: "001",
        school: "TÜ",
        sex: "N",
        sport: "Korvpall",
        team: "Kotkad",
      },
      {
        externalId: "002",
        school: "TTÜ",
        sex: "M",
        sport: "Jalgpall",
        team: "Kotkad",
      },
    ]);
  });
  it("näitab vigast veergu või rida", async () => {
    await expect(parseTeamImport(await workbook([], ["Vale"]))).rejects.toThrow(
      "Veerus 1",
    );
    await expect(
      parseTeamImport(
        await workbook([["1", "Nimi", "TÜ", "X", "Ala", "Tiim"]]),
      ),
    ).rejects.toThrow("Rida 2");
  });
});
