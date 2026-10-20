import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { parseResultWorkbook } from "./result-import";
import {
  createSportTemplate,
  sportTemplateHeaders,
  timeTemplateColumns,
} from "./sport-template";

describe("sport result template", () => {
  it("creates individual points headers", () => {
    expect(
      sportTemplateHeaders({
        name: "Kuul",
        form: "individual",
        teamMaxSize: null,
        resultType: "points",
        timeHasSeparateStart: false,
      }),
    ).toEqual(["ID", "Punktid", "Olek (tulemus/DSQ/DNS)"]);
  });

  it("creates one optional member column per team maximum", () => {
    const headers = sportTemplateHeaders({
      name: "Võrkpall",
      form: "team",
      teamMaxSize: 4,
      resultType: "manual_place",
      timeHasSeparateStart: false,
    });
    expect(headers).toEqual([
      "Võistkonna nimi",
      "Liige 1 ID",
      "Liige 2 ID",
      "Liige 3 ID",
      "Liige 4 ID",
      "Koht",
      "Olek (tulemus/DSQ/DNS)",
    ]);
  });

  it("includes points and separate start/finish fields", () => {
    expect(
      sportTemplateHeaders({
        name: "Orienteerumine",
        form: "individual",
        teamMaxSize: null,
        resultType: "points_and_time",
        timeHasSeparateStart: true,
      }),
    ).toEqual([
      "ID",
      "Punktid",
      "Stardi tund",
      "Stardi minut",
      "Stardi sekund",
      "Stardi sajandik",
      "Lõpu tund",
      "Lõpu minut",
      "Lõpu sekund",
      "Lõpu sajandik",
      "Olek (tulemus/DSQ/DNS)",
    ]);
  });

  it("creates one column for each interim score", () => {
    expect(
      sportTemplateHeaders({
        name: "Laskmine",
        form: "individual",
        teamMaxSize: null,
        resultType: "points",
        pointsSegmentsCount: 3,
        timeHasSeparateStart: false,
      }),
    ).toEqual([
      "ID",
      "Vahetulemus 1",
      "Vahetulemus 2",
      "Vahetulemus 3",
      "Olek (tulemus/DSQ/DNS)",
    ]);
  });

  it("round trips registered participants with interim scores", async () => {
    const sport = {
      name: "Laskmine",
      form: "individual" as const,
      teamMaxSize: null,
      resultType: "points" as const,
      pointsSegmentsCount: 2,
      timeHasSeparateStart: false,
    };
    const bytes = await createSportTemplate(sport, [
      {
        ID: "1001",
        "Vahetulemus 1": 3,
        "Vahetulemus 2": "",
        "Olek (tulemus/DSQ/DNS)": "tulemus",
      },
    ]);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(bytes);
    expect(book.worksheets[0].getCell("A2").text).toBe("1001");
    book.worksheets[0].getCell("C2").value = 4;
    const parsed = await parseResultWorkbook(
      await book.xlsx.writeBuffer(),
      sport,
    );
    expect(parsed.rows[0]).toMatchObject({
      externalId: "1001",
      pointSegments: ["3", "4"],
      points: 7,
      status: "valid",
    });
  });

  it("writes existing times into the four matching Excel columns", async () => {
    const sport = {
      name: "Jooks",
      form: "individual" as const,
      teamMaxSize: null,
      resultType: "time" as const,
      timeHasSeparateStart: false,
    };
    const bytes = await createSportTemplate(sport, [
      {
        ID: "1001",
        ...timeTemplateColumns("", 372345),
      },
    ]);
    const parsed = await parseResultWorkbook(bytes, sport);
    expect(parsed.rows[0]).toMatchObject({
      externalId: "1001",
      finishCentiseconds: 372345,
      status: "valid",
    });
  });
});
