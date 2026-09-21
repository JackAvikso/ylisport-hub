import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { formatCentiseconds } from "@/domain/results-ranking";
import { formatPlace } from "@/domain/scoring";
import type { SportResultData } from "@/results/service";
import { resultText } from "@/components/public-result-table";

type Data = NonNullable<SportResultData>;
type FlatRow = { category: string; place: string; id: string; name: string; sex: string; institution: string; representedInstitution: string; team: string; points: string; time: string; result: string; performance: string };

function numeric(value: string | null): string { return value == null ? "" : new Intl.NumberFormat("et-EE", { maximumFractionDigits: 2 }).format(Number(value)); }

export function flattenSportResults(data: Data): FlatRow[] {
  const rows: FlatRow[] = [];
  for (const category of ["M", "N", "mixed"] as const) {
    for (const ranked of data.rankedByCategory[category]) {
      const source = data.rows.find((row) => row.entry.id === ranked.entryId)!;
      const members = data.members.filter((member) => member.entryId === ranked.entryId);
      members.forEach((member, index) => rows.push({
        category: category === "mixed" ? "Ühisarvestus" : category === "M" ? "Mehed" : "Naised",
        place: ranked.place ? formatPlace(ranked.place) : "",
        id: member.externalId ?? "",
        name: member.fullName ?? "",
        sex: member.sex ?? "",
        institution: member.institutionName ?? "",
        representedInstitution: source.representedInstitutionName ?? "",
        team: source.entry.teamName ?? "",
        points: ranked.displayStatus === "ranked" ? numeric(source.result.points) : "",
        time: ranked.displayStatus === "ranked" ? formatCentiseconds(source.result.elapsedCentiseconds) : "",
        result: resultText(data, ranked.entryId, ranked.displayStatus),
        performance: index === 0 && ranked.performancePoints != null ? String(ranked.performancePoints) : "",
      }));
    }
  }
  return rows;
}

export async function createSportXlsx(data: Data, event: { name: string; location: string | null }): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook(); workbook.creator = "Spordiarvestus";
  const sheet = workbook.addWorksheet("Tulemused", { views: [{ state: "frozen", ySplit: 4 }] });
  sheet.addRow([event.name]); sheet.addRow([data.sport.name]); sheet.addRow([]);
  const headers = ["Arvestus", "Koht", "ID", "Nimi", ...(data.sport.sexMode === "mixed" ? ["Sugu"] : []), "Kõrgkool", ...(data.sport.form === "team" ? ["Esindatav kõrgkool", "Võistkond"] : []), ...(data.sport.resultType === "points_and_time" ? ["Punktid", "Aeg"] : data.sport.resultType === "manual_place" ? [] : ["Tulemus"]), ...(data.sport.includeInPerformance ? ["Paremusarvestus"] : [])];
  sheet.addRow(headers);
  for (const row of flattenSportResults(data)) {
    sheet.addRow([row.category, row.place, row.id, row.name, ...(data.sport.sexMode === "mixed" ? [row.sex] : []), row.institution, ...(data.sport.form === "team" ? [row.representedInstitution, row.team] : []), ...(data.sport.resultType === "points_and_time" ? [row.points || row.result, row.time] : data.sport.resultType === "manual_place" ? [] : [row.result]), ...(data.sport.includeInPerformance ? [row.performance] : [])]);
  }
  sheet.mergeCells(1, 1, 1, headers.length); sheet.mergeCells(2, 1, 2, headers.length);
  sheet.getRow(1).font = { bold: true, size: 16, color: { argb: "FF082744" } }; sheet.getRow(2).font = { bold: true, size: 13 };
  const header = sheet.getRow(4); header.font = { bold: true, color: { argb: "FFFFFFFF" } }; header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF082744" } };
  sheet.columns = headers.map((headerText) => ({ width: Math.max(12, Math.min(30, headerText.length + 4)) })); sheet.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: headers.length } };
  return workbook.xlsx.writeBuffer();
}

function asciiSafe(text: string): string {
  return text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/–/g, "-");
}

export async function createSportPdf(data: Data, event: { name: string; location: string | null; logoPath?: string | null }, publicationLabel: string): Promise<ArrayBuffer> {
  const pdf = await PDFDocument.create(); const regular = await pdf.embedFont(StandardFonts.Helvetica); const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logoMatch = event.logoPath?.match(/^data:image\/(png|jpeg);base64,(.+)$/); const logo = logoMatch ? logoMatch[1] === "png" ? await pdf.embedPng(Buffer.from(logoMatch[2], "base64")) : await pdf.embedJpg(Buffer.from(logoMatch[2], "base64")) : null;
  const flat = flattenSportResults(data); const pageSize: [number, number] = [841.89, 595.28]; let page = pdf.addPage(pageSize); let y = 550; let pageNumber = 1;
  const drawHeader = () => { if (logo) { const scale = Math.min(48 / logo.width, 38 / logo.height); page.drawImage(logo, { x: 756, y: y - 18, width: logo.width * scale, height: logo.height * scale }); } page.drawText(asciiSafe(event.name), { x: 36, y, size: 16, font: bold, color: rgb(0.03, 0.15, 0.27) }); y -= 22; page.drawText(asciiSafe(`${data.sport.name} - ${publicationLabel}`), { x: 36, y, size: 12, font: bold }); y -= 18; page.drawText(asciiSafe(event.location ?? ""), { x: 36, y, size: 9, font: regular, color: rgb(0.3, 0.35, 0.4) }); y -= 24; };
  const drawColumns = () => { page.drawRectangle({ x: 32, y: y - 4, width: 778, height: 18, color: rgb(0.03, 0.15, 0.27) }); [["Koht", 36], ["ID", 78], ["Nimi", 135], ["Korgkool", 280], ["Voistkond", 465], ["Tulemus", 610], ["Punkte", 730]].forEach(([text, x]) => page.drawText(String(text), { x: Number(x), y, size: 8, font: bold, color: rgb(1, 1, 1) })); y -= 18; };
  const newPage = () => { page.drawText(`Lk ${pageNumber}`, { x: 770, y: 18, size: 8, font: regular }); pageNumber += 1; page = pdf.addPage(pageSize); y = 550; drawHeader(); drawColumns(); };
  drawHeader(); drawColumns();
  for (const row of flat) { if (y < 42) newPage(); const cells: Array<[string, number, number]> = [[row.place, 36, 38], [row.id, 78, 52], [row.name, 135, 140], [row.institution, 280, 180], [row.team, 465, 140], [data.sport.resultType === "points_and_time" ? `${row.points} ${row.time}` : row.result, 610, 110], [row.performance, 730, 70]]; for (const [text, x, maxWidth] of cells) { let shown = asciiSafe(text); while (shown.length > 3 && regular.widthOfTextAtSize(shown, 7.5) > maxWidth) shown = `${shown.slice(0, -4)}...`; page.drawText(shown, { x, y, size: 7.5, font: regular }); } page.drawLine({ start: { x: 32, y: y - 3 }, end: { x: 810, y: y - 3 }, thickness: 0.3, color: rgb(0.82, 0.85, 0.87) }); y -= 15; }
  page.drawText(`Lk ${pageNumber}`, { x: 770, y: 18, size: 8, font: regular });
  const bytes = await pdf.save(); return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}
