import ExcelJS from "exceljs";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import {
  createSchoolActivityPdf,
  createSchoolActivityXlsx,
} from "./school-activity-export";

const ranking = {
  included: [
    {
      institutionId: "a",
      institutionName: "ELA",
      place: 1,
      participationCount: 36,
      participantCount: 40,
      activity: 0.9,
      points: 24,
    },
  ],
  outside: [
    {
      institutionId: "b",
      institutionName: "EKA",
      place: 1,
      participationCount: 5,
      participantCount: 20,
      activity: 0.25,
      points: 2,
    },
  ],
};

describe("school activity exports", () => {
  it("exports included and outside schools with the same ranking values", async () => {
    const xlsx = await createSchoolActivityXlsx(ranking, 25);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(xlsx);
    const sheet = workbook.worksheets[0];
    expect(sheet.getRow(3).values).toEqual([, 1, "ELA", 0.9, 36, 40, 24]);
    expect(sheet.getRow(7).values).toEqual([, 1, "EKA", 0.25, 5, 20, 2]);
    const pdf = await PDFDocument.load(
      await createSchoolActivityPdf(ranking, 25),
    );
    expect(pdf.getPageCount()).toBe(1);
  });
});
