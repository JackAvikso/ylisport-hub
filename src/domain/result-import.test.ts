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
  it.each(["points", "manual_place", "time", "points_and_time"] as const)(
    "defaults blank status to Tulemus for team %s results without overriding explicit statuses",
    async (resultType) => {
      const parsed = await parseResultWorkbook(
        await workbook(
          [
            "Võistkonna nimi",
            "Liige 1 ID",
            "Liige 2 ID",
            "Punktid",
            "Koht",
            "Sekund",
            "Olek (tulemus/DSQ/DNS)",
          ],
          [
            ["A", "1", "2", 0, 1, 10, ""],
            ["B", "3", "4", 0, 2, 20, "  "],
            ["C", "5", "6", null, null, null, "DSQ"],
            ["D", "7", "8", null, null, null, "DNS"],
            ["E", "9", "10", null, null, null, ""],
          ],
        ),
        {
          form: "team",
          teamMaxSize: 2,
          resultType,
          timeHasSeparateStart: false,
        },
      );
      expect(parsed.headerErrors).toEqual([]);
      expect(parsed.rows.map((row) => row.status)).toEqual([
        "valid",
        "valid",
        "dsq",
        "dns",
        "missing",
      ]);
      expect(parsed.rows.every((row) => row.errors.length === 0)).toBe(true);
    },
  );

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

  it("sums all imported interim scores and keeps incomplete rows unfinished", async () => {
    const parsed = await parseResultWorkbook(
      await workbook(
        ["ID", "Vahetulemus 1", "Vahetulemus 2", "Vahetulemus 3"],
        [
          ["1", 1.25, 2.5, 3],
          ["2", 1, "", 2],
        ],
      ),
      {
        form: "individual",
        teamMaxSize: null,
        resultType: "points",
        pointsSegmentsCount: 3,
        timeHasSeparateStart: false,
      },
    );
    expect(parsed.rows[0]).toMatchObject({
      points: 6.75,
      status: "valid",
      pointSegments: ["1.25", "2.5", "3"],
    });
    expect(parsed.rows[1]).toMatchObject({
      points: 3,
      status: "missing",
      pointSegments: ["1", null, "2"],
    });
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
        teamMinSize: 2,
        resultType: "manual_place",
        timeHasSeparateStart: false,
      },
    );
    expect(parsed.rows[0].errors).toContain(
      "Võistkonnas peab olema vähemalt 2 liiget.",
    );
  });

  it("reads seconds and hundredths as separate time columns", async () => {
    const parsed = await parseResultWorkbook(
      await workbook(
        ["ID", "Tund", "Minut", "Sekund", "Sajandik"],
        [["1", 1, 2, 3, 45]],
      ),
      {
        form: "individual",
        teamMaxSize: null,
        resultType: "time",
        timeHasSeparateStart: false,
      },
    );
    expect(parsed.rows[0]).toMatchObject({
      finishCentiseconds: 372345,
      status: "valid",
      errors: [],
    });
  });

  it("keeps old templates with decimal seconds in the sajandik column readable", async () => {
    const parsed = await parseResultWorkbook(
      await workbook(["ID", "Tund", "Minut", "Sajandik"], [["1", 1, 2, 3.45]]),
      {
        form: "individual",
        teamMaxSize: null,
        resultType: "time",
        timeHasSeparateStart: false,
      },
    );
    expect(parsed.rows[0].finishCentiseconds).toBe(372345);
  });

  it("reads separate start and finish time components", async () => {
    const parsed = await parseResultWorkbook(
      await workbook(
        [
          "ID",
          "Stardi tund",
          "Stardi minut",
          "Stardi sekund",
          "Stardi sajandik",
          "Lõpu tund",
          "Lõpu minut",
          "Lõpu sekund",
          "Lõpu sajandik",
        ],
        [["1", 0, 1, 2, 3, 0, 2, 4, 5]],
      ),
      {
        form: "individual",
        teamMaxSize: null,
        resultType: "time",
        timeHasSeparateStart: true,
      },
    );
    expect(parsed.rows[0]).toMatchObject({
      startCentiseconds: 6203,
      finishCentiseconds: 12405,
      errors: [],
    });
  });
});
