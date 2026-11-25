import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type {
  ParticipantActivityRow,
  ReportColumn,
  SchoolReportRow,
} from "@/reports/service";

type ReportData = {
  title: string;
  columns: ReportColumn[];
  schoolRows?: SchoolReportRow[];
  participantRows?: ParticipantActivityRow[];
};

export function createReportWorkbook(data: ReportData): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Ylisport Hub";
  const sheet = workbook.addWorksheet("Koond", {
    views: [
      { state: "frozen", ySplit: 2, xSplit: data.participantRows ? 5 : 3 },
    ],
  });
  const baseHeaders = data.participantRows
    ? ["ID", "Nimi", "Sugu", "Kõrgkool", "Kokku"]
    : ["Koht", "Kõrgkool", "Kokku"];
  sheet.addRow([data.title]);
  sheet.addRow([...baseHeaders, ...data.columns.map((column) => column.label)]);
  if (data.participantRows)
    for (const row of data.participantRows)
      sheet.addRow([
        row.externalId,
        row.fullName,
        row.sex,
        row.institutionName,
        row.total,
        ...data.columns.map((column) => row.cells[column.key] ?? ""),
      ]);
  if (data.schoolRows)
    for (const row of data.schoolRows)
      sheet.addRow([
        row.place,
        row.institutionName,
        row.total,
        ...data.columns.map((column) => row.cells[column.key] ?? ""),
      ]);
  sheet.mergeCells(1, 1, 1, baseHeaders.length + data.columns.length);
  sheet.getRow(1).font = { bold: true, size: 16 };
  const header = sheet.getRow(2);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF082744" },
  };
  sheet.columns = [
    ...baseHeaders.map((headerText) => ({
      width: headerText === "Nimi" || headerText === "Kõrgkool" ? 28 : 12,
    })),
    ...data.columns.map(() => ({ width: 18 })),
  ];
  sheet.autoFilter = {
    from: { row: 2, column: 1 },
    to: { row: 2, column: baseHeaders.length + data.columns.length },
  };
  return workbook;
}

export async function createReportXlsx(data: ReportData): Promise<ArrayBuffer> {
  return createReportWorkbook(data).xlsx.writeBuffer();
}

function safe(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/–/g, "-");
}

export async function createReportPdf(data: ReportData): Promise<ArrayBuffer> {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const rows = data.participantRows ?? data.schoolRows ?? [];
  const participantMode = Boolean(data.participantRows);
  const chunkSize = participantMode ? 6 : 8;
  const generatedAt = new Intl.DateTimeFormat("et-EE", {
    dateStyle: "short",
    timeStyle: "short",
    hourCycle: "h23",
    timeZone: "Europe/Tallinn",
  }).format(new Date());
  let pageNo = 0;
  for (
    let start = 0;
    start < Math.max(1, data.columns.length);
    start += chunkSize
  ) {
    const columns = data.columns.slice(start, start + chunkSize);
    const fixedLabels = participantMode
      ? ["ID", "Nimi", "Sugu", "Korgkool", "Kokku"]
      : ["Koht", "Korgkool", "Kokku"];
    const fixedX = participantMode ? [30, 78, 195, 225, 390] : [30, 78, 230];
    const startX = participantMode ? 435 : 280;
    const columnWidth = participantMode ? 65 : 65;
    let page = pdf.addPage([841.89, 595.28]);
    let y = 0;

    const drawPageHeader = () => {
      pageNo += 1;
      y = 555;
      page.drawText(safe(data.title), {
        x: 30,
        y,
        size: 14,
        font: bold,
        color: rgb(0.03, 0.15, 0.27),
      });
      page.drawText(
        `Alad ${start + 1}-${start + columns.length} / ${data.columns.length}`,
        { x: 680, y: 555, size: 7, font: regular },
      );
      y -= 25;
      fixedLabels.forEach((label, index) =>
        page.drawText(label, { x: fixedX[index], y, size: 7, font: bold }),
      );
      columns.forEach((column, index) =>
        page.drawText(safe(column.label).slice(0, 11), {
          x: startX + index * columnWidth,
          y,
          size: 6.2,
          font: bold,
        }),
      );
      y -= 14;
    };

    const drawPageFooter = () => {
      page.drawText(`Koostatud ${safe(generatedAt)}`, {
        x: 30,
        y: 16,
        size: 7,
        font: regular,
      });
      page.drawText(`Lk ${pageNo}`, {
        x: 790,
        y: 16,
        size: 7,
        font: regular,
      });
    };

    drawPageHeader();
    for (const row of rows) {
      if (y < 35) {
        drawPageFooter();
        page = pdf.addPage([841.89, 595.28]);
        drawPageHeader();
      }
      const participant = "externalId" in row;
      const fixed = participant
        ? [
            row.externalId,
            row.fullName,
            row.sex,
            row.institutionName,
            String(row.total),
          ]
        : [row.place, row.institutionName, String(row.total)];
      fixed.forEach((value, index) =>
        page.drawText(
          safe(String(value)).slice(
            0,
            participant && index === 1
              ? 22
              : participant && index === 3
                ? 27
                : index === 1
                  ? 28
                  : 9,
          ),
          {
            x: fixedX[index],
            y,
            size: 6.5,
            font: regular,
          },
        ),
      );
      columns.forEach((column, index) =>
        page.drawText(String(row.cells[column.key] ?? ""), {
          x: startX + index * columnWidth,
          y,
          size: 6.5,
          font: regular,
        }),
      );
      y -= 11;
    }
    drawPageFooter();
  }
  const bytes = await pdf.save();
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}
