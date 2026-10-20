import ExcelJS from "exceljs";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import type { ParticipantActivityRow, ReportColumn } from "@/reports/service";
import { createReportPdf, createReportXlsx } from "./report-export";

function columns(count: number): ReportColumn[] {
  return Array.from({ length: count }, (_, index) => ({
    key: `sport-${index}_mixed`,
    sportId: `sport-${index}`,
    category: "mixed" as const,
    number: index + 1,
    sportName: `Ala ${index + 1}`,
    label: `${String(index + 1).padStart(2, "0")}. Ala ${index + 1}`,
    order: index + 1,
  }));
}

function participants(
  count: number,
  reportColumns: ReportColumn[],
): ParticipantActivityRow[] {
  return Array.from({ length: count }, (_, index) => ({
    participantId: `participant-${index}`,
    externalId: String(index + 1),
    fullName: `Osaleja ${index + 1}`,
    sex: index % 2 === 0 ? ("M" as const) : ("N" as const),
    institutionId: `institution-${index % 5}`,
    institutionName: `Kõrgkool ${index % 5}`,
    total: reportColumns.length,
    cells: Object.fromEntries(reportColumns.map((column) => [column.key, "1"])),
  }));
}

describe("report exports", () => {
  it("keeps every participant identity column in the activity workbook", async () => {
    const reportColumns = columns(2);
    const output = await createReportXlsx({
      title: "Individuaalne aktiivsus",
      columns: reportColumns,
      participantRows: participants(2, reportColumns),
    });
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(output);
    const sheet = workbook.getWorksheet("Koond");

    expect(sheet?.getRow(2).values).toEqual([
      undefined,
      "ID",
      "Nimi",
      "Sugu",
      "Kõrgkool",
      "Kokku",
      "01. Ala 1",
      "02. Ala 2",
    ]);
    expect(sheet?.getRow(3).values).toEqual([
      undefined,
      "1",
      "Osaleja 1",
      "M",
      "Kõrgkool 0",
      2,
      "1",
      "1",
    ]);
  });

  it("splits a large participant report across category blocks and pages", async () => {
    const reportColumns = columns(7);
    const output = await createReportPdf({
      title: "Individuaalne aktiivsus",
      columns: reportColumns,
      participantRows: participants(100, reportColumns),
    });
    const pdf = await PDFDocument.load(output);

    expect(pdf.getPageCount()).toBe(6);
  });
});
