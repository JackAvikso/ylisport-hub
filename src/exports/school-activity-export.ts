import { formatSchoolActivityPlace } from "@/reports/school-activity-ranking";
import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { SchoolActivityRankingRow } from "@/reports/school-activity-ranking";

type Ranking = {
  included: SchoolActivityRankingRow[];
  outside: SchoolActivityRankingRow[];
};

const headers = [
  "Koht",
  "Kõrgkool",
  "Aktiivsus",
  "Osaluskordi",
  "Osalejaid",
  "Aktiivsuse üldarvestus",
];

export function createSchoolActivityWorkbook(
  ranking: Ranking,
  minimumParticipants: number,
  showPoints = true,
): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Ylisport Hub";
  const sheet = workbook.addWorksheet("Aktiivsusarvestus");
  const columns = showPoints ? headers : headers.slice(0, -1);
  sheet.columns = [
    { width: 10 },
    { width: 32 },
    { width: 16 },
    { width: 17 },
    { width: 16 },
    ...(showPoints ? [{ width: 26 }] : []),
  ];
  const section = (title: string, rows: SchoolActivityRankingRow[]) => {
    const titleRow = sheet.addRow([title]);
    sheet.mergeCells(titleRow.number, 1, titleRow.number, columns.length);
    titleRow.font = { bold: true, size: 14 };
    titleRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF24C9C5" },
    };
    const headerRow = sheet.addRow(columns);
    headerRow.font = { bold: true };
    for (const row of rows) {
      const dataRow = sheet.addRow([
        row.placeTo && row.placeTo > row.place
          ? formatSchoolActivityPlace(row)
          : row.place,
        row.institutionName,
        row.activity,
        row.participationCount,
        row.participantCount,
        ...(showPoints ? [row.points] : []),
      ]);
      dataRow.getCell(3).numFmt = "0.00";
    }
    sheet.addRow([]);
  };
  section(
    `Aktiivsusarvestus (vähemalt ${minimumParticipants} osalejat)`,
    ranking.included,
  );
  section("Väljaspool aktiivsusarvestust", ranking.outside);
  return workbook;
}

export async function createSchoolActivityXlsx(
  ...args: Parameters<typeof createSchoolActivityWorkbook>
): Promise<ArrayBuffer> {
  return createSchoolActivityWorkbook(...args).xlsx.writeBuffer();
}

export async function createSchoolActivityPdf(
  ranking: Ranking,
  minimumParticipants: number,
  showPoints = true,
): Promise<ArrayBuffer> {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const positions = [35, 91, 307, 396, 497, 590];
  let page = pdf.addPage([841.89, 595.28]);
  let y = 555;
  let pageNo = 1;
  const nextPage = () => {
    page = pdf.addPage([841.89, 595.28]);
    pageNo += 1;
    y = 555;
  };
  const line = (values: string[], heading = false) => {
    if (y < 40) nextPage();
    values.forEach((value, index) => {
      page.drawText(
        value
          .normalize("NFKD")
          .replace(/[\u0300-\u036f]/g, "")
          .slice(0, index === 1 ? 32 : 25),
        {
          x: positions[index],
          y,
          size: heading ? 8 : 9,
          font: heading ? bold : regular,
          color: rgb(0.03, 0.15, 0.27),
        },
      );
    });
    y -= heading ? 22 : 17;
  };
  const section = (title: string, rows: SchoolActivityRankingRow[]) => {
    if (y < 100) nextPage();
    page.drawText(title.normalize("NFKD").replace(/[\u0300-\u036f]/g, ""), {
      x: 35,
      y,
      size: 15,
      font: bold,
      color: rgb(0.03, 0.15, 0.27),
    });
    y -= 28;
    line(
      [
        "Koht",
        "Korgkool",
        "Aktiivsus",
        "Osaluskordi",
        "Osalejaid",
        ...(showPoints ? ["Punktid"] : []),
      ],
      true,
    );
    if (!rows.length) line(["", "Korgkoole ei ole."]);
    for (const row of rows)
      line([
        formatSchoolActivityPlace(row),
        row.institutionName,
        row.activity.toFixed(2),
        String(row.participationCount),
        String(row.participantCount),
        ...(showPoints ? [String(row.points)] : []),
      ]);
    y -= 20;
  };
  section(
    `Aktiivsusarvestus (vahemalt ${minimumParticipants} osalejat)`,
    ranking.included,
  );
  section("Valjaspool aktiivsusarvestust", ranking.outside);
  for (let index = 0; index < pdf.getPageCount(); index++) {
    pdf.getPage(index).drawText(`${index + 1} / ${pageNo}`, {
      x: 778,
      y: 16,
      size: 8,
      font: regular,
    });
  }
  const bytes = await pdf.save();
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}
