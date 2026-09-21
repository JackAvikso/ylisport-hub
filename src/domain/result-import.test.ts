import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { parseResultWorkbook } from "./result-import";

async function workbook(
  headers: string[],
  rows: unknown[][],
): Promise<ArrayBuffer> {
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("Tulemused");
  sheet.addRow(headers);
  rows.forEach((row) => sheet.addRow(row));
  return book.xlsx.writeBuffer();
}

describe("result workbook parser", () => {
  it("parses individual points and continues with a missing ID", async () => {
    const parsed = await parseResultWorkbook(
      await workbook(
        ["ID", "Punktid", "Olek (tulemus/DSQ/DNS)"],
        [
          ["1", 12, ""],
          ["", 4, ""],
        ],
      ),
      {
        form: "individual",
        teamMaxSize: null,
        resultType: "points",
        timeHasSeparateStart: false,
      },
    );
    expect(parsed.rows[0]).toMatchObject({
      externalId: "1",
      points: 12,
      status: "valid",
      errors: [],
    });
    expect(parsed.rows[1].errors).toContain("ID puudub.");
  });

  it("marks duplicate IDs in the same file", async () => {
    const parsed = await parseResultWorkbook(
      await workbook(
        ["ID", "Punktid"],
        [
          ["1", 12],
          ["1", 10],
        ],
      ),
      {
        form: "individual",
        teamMaxSize: null,
        resultType: "points",
        timeHasSeparateStart: false,
      },
    );
    expect(
      parsed.rows.every((row) =>
        row.errors.includes("ID kordub impordifailis."),
      ),
    ).toBe(true);
  });

  it("rejects a team with too few members", async () => {
    const parsed = await parseResultWorkbook(
      await workbook(
        ["Võistkonna nimi", "Liige 1 ID", "Liige 2 ID", "Koht"],
        [["A", "1", "", 1]],
      ),
      {
        form: "team",
        teamMaxSize: 2,
        resultType: "manual_place",
        timeHasSeparateStart: false,
      },
    );
    expect(parsed.rows[0].errors).toContain(
      "Võistkonnas peab olema vähemalt 2 liiget.",
    );
  });
});
