import {
  Document,
  HeadingLevel,
  Packer,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import ExcelJS from "exceljs";
import { PDFDocument } from "pdf-lib";
import type { PrintFormat } from "@/reports/print-options";

export type PrintSection = {
  label: string;
  workbook: () => ExcelJS.Workbook;
  pdf: () => Promise<ArrayBuffer>;
};

export const printContentTypes: Record<PrintFormat, string> = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pdf: "application/pdf",
};

function wordTables(sheet: ExcelJS.Worksheet): Table[] {
  const columnCount = sheet.columnCount;
  const tables: Table[] = [];
  // Repeat the key columns when an overview needs more than one horizontal band.
  const fixed = columnCount > 8 ? [1, 2, 3, 4] : [];
  for (
    let start = fixed.length + 1;
    start <= columnCount;
    start += 8 - fixed.length
  ) {
    const columns = [...fixed];
    for (
      let index = start;
      index <= Math.min(columnCount, start + 7 - fixed.length);
      index++
    ) {
      columns.push(index);
    }
    const rows: TableRow[] = [];
    sheet.eachRow({ includeEmpty: true }, (row) => {
      const bold = Boolean(row.font?.bold);
      rows.push(
        new TableRow({
          cantSplit: true,
          children: columns.map((column) => {
            const cell = row.getCell(column);
            const text = cell.isMerged && cell.master !== cell ? "" : cell.text;
            return new TableCell({
              children: [
                new Paragraph({
                  children: [new TextRun({ text, bold, size: 18 })],
                }),
              ],
            });
          }),
        }),
      );
    });
    tables.push(
      new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }),
    );
  }
  return tables;
}

export async function createResultsPrint(
  format: PrintFormat,
  sections: AsyncIterable<PrintSection>,
): Promise<ArrayBuffer | Uint8Array<ArrayBuffer>> {
  if (format === "pdf") {
    const result = await PDFDocument.create();
    for await (const section of sections) {
      const source = await PDFDocument.load(await section.pdf());
      for (const page of await result.copyPages(
        source,
        source.getPageIndices(),
      )) {
        result.addPage(page);
      }
    }
    return Uint8Array.from(await result.save());
  }

  if (format === "xlsx") {
    const result = new ExcelJS.Workbook();
    result.creator = "Ylisport Hub";
    for await (const section of sections) {
      const [source] = section.workbook().worksheets;
      const name = section.label
        .replace(/[\\/*?:[\]]/g, " ")
        .trim()
        .replace(/^'+|'+$/g, "");
      const prefix = `${result.worksheets.length + 1}. `;
      const sheet = result.addWorksheet(
        prefix + name.slice(0, 31 - prefix.length),
        { views: source.views },
      );
      sheet.columns = source.columns.map((column) => ({ width: column.width }));
      source.eachRow({ includeEmpty: true }, (row, rowNumber) => {
        const target = sheet.getRow(rowNumber);
        target.height = row.height;
        row.eachCell({ includeEmpty: true }, (cell, column) => {
          if (cell.isMerged && cell.master !== cell) return;
          const copy = target.getCell(column);
          copy.value = cell.value;
          copy.style = cell.style;
        });
      });
      for (const range of source.model.merges) sheet.mergeCells(range);
      sheet.autoFilter = source.autoFilter;
    }
    return result.xlsx.writeBuffer();
  }

  const wordSections = [];
  for await (const section of sections) {
    const [sheet] = section.workbook().worksheets;
    wordSections.push({
      properties: {
        page: { size: { orientation: PageOrientation.LANDSCAPE } },
      },
      children: [
        new Paragraph({ text: section.label, heading: HeadingLevel.HEADING_1 }),
        ...wordTables(sheet).flatMap((table, index) =>
          index ? [new Paragraph({}), table] : [table],
        ),
      ],
    });
  }
  return Uint8Array.from(
    await Packer.toBuffer(new Document({ sections: wordSections })),
  );
}
