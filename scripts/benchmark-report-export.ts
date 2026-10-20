import { PDFDocument } from "pdf-lib";
import {
  createReportPdf,
  createReportXlsx,
} from "../src/exports/report-export";
import type {
  ParticipantActivityRow,
  ReportColumn,
} from "../src/reports/service";

const participantCount = 2_000;
const categoryCount = 50;
const columns: ReportColumn[] = Array.from(
  { length: categoryCount },
  (_, index) => ({
    key: `sport-${index}_mixed`,
    sportId: `sport-${index}`,
    category: "mixed",
    number: index + 1,
    sportName: `Spordiala ${index + 1}`,
    label: `${String(index + 1).padStart(2, "0")}. Spordiala ${index + 1}`,
    order: index + 1,
  }),
);
const participantRows: ParticipantActivityRow[] = Array.from(
  { length: participantCount },
  (_, index) => ({
    participantId: `participant-${index}`,
    externalId: String(index + 1),
    fullName: `Testosaleja ${index + 1}`,
    sex: index % 2 === 0 ? "M" : "N",
    institutionId: `institution-${index % 20}`,
    institutionName: `Testkõrgkool ${index % 20}`,
    total: Math.ceil(categoryCount / 3),
    cells: Object.fromEntries(
      columns.map((column, columnIndex) => [
        column.key,
        (index + columnIndex) % 3 === 0 ? "1" : null,
      ]),
    ),
  }),
);

const startedAt = performance.now();
const xlsx = await createReportXlsx({
  title: "Individuaalne aktiivsus",
  columns,
  participantRows,
});
const xlsxFinishedAt = performance.now();
const pdfBytes = await createReportPdf({
  title: "Individuaalne aktiivsus",
  columns,
  participantRows,
});
const pdfFinishedAt = performance.now();
const pdf = await PDFDocument.load(pdfBytes);

if (pdf.getPageCount() < 400 || xlsx.byteLength < 100_000) {
  throw new Error("Suure aruande väljund on ootamatult puudulik.");
}

console.log(
  JSON.stringify(
    {
      participants: participantCount,
      categories: categoryCount,
      xlsxMilliseconds: Math.round(xlsxFinishedAt - startedAt),
      pdfMilliseconds: Math.round(pdfFinishedAt - xlsxFinishedAt),
      xlsxBytes: xlsx.byteLength,
      pdfBytes: pdfBytes.byteLength,
      pdfPages: pdf.getPageCount(),
      residentMemoryMegabytes: Math.round(
        process.memoryUsage().rss / 1024 / 1024,
      ),
    },
    null,
    2,
  ),
);
