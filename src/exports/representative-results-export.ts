import ExcelJS from "exceljs";
import type { RepresentativeResultRow } from "@/representatives/results";

export async function createRepresentativeResultsXlsx(input: {
  eventName: string;
  institutionName: string;
  rows: RepresentativeResultRow[];
}): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Ylisport Hub";
  const sheet = workbook.addWorksheet("Tulemused", {
    views: [{ state: "frozen", ySplit: 3 }],
  });
  const segmentCount = Math.max(
    0,
    ...input.rows.map((row) => row.pointSegments.length),
  );
  const headers = [
    "Spordiala",
    "Arvestus",
    "Võistkond",
    "Oma kõrgkooli osalejad",
    ...Array.from(
      { length: segmentCount },
      (_, index) => `Vahetulemus ${index + 1}`,
    ),
    "Lõppskoor / tulemus",
    "Koht",
    "Avaldamine",
  ];
  sheet.addRow([input.eventName]);
  sheet.addRow([input.institutionName]);
  sheet.addRow(headers);
  for (const row of input.rows)
    sheet.addRow([
      row.sportName,
      row.category,
      row.teamName,
      row.participants,
      ...Array.from({ length: segmentCount }, (_, index) =>
        row.pointSegments[index] == null
          ? ""
          : Number(row.pointSegments[index]),
      ),
      row.resultNumeric ?? row.result,
      row.place,
      row.publication,
    ]);
  sheet.mergeCells(1, 1, 1, headers.length);
  sheet.mergeCells(2, 1, 2, headers.length);
  sheet.getRow(1).font = { bold: true, size: 16 };
  sheet.getRow(2).font = { bold: true, size: 13 };
  sheet.getRow(3).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(3).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF082744" },
  };
  sheet.columns = headers.map((header) => ({
    width: Math.min(36, Math.max(16, header.length + 4)),
  }));
  sheet.autoFilter = {
    from: { row: 3, column: 1 },
    to: { row: 3, column: headers.length },
  };
  return workbook.xlsx.writeBuffer();
}
