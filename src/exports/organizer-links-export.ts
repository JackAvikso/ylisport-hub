import ExcelJS from "exceljs";
import {
  Document,
  ExternalHyperlink,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  TableLayoutType,
} from "docx";
import { PDFDocument, PDFString, StandardFonts, rgb } from "pdf-lib";

export type OrganizerLinksExport = {
  eventName: string;
  rows: Array<{ name: string; url: string }>;
};
const headers = ["Spordiala", "Korraldaja link"];

export async function createOrganizerLinksXlsx(data: OrganizerLinksExport) {
  const book = new ExcelJS.Workbook();
  book.creator = "Ylisport Hub";
  const sheet = book.addWorksheet("Korraldajate lingid", {
    views: [{ state: "frozen", ySplit: 4, showGridLines: false }],
    pageSetup: {
      paperSize: 9,
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      printTitlesRow: "1:4",
    },
  });
  sheet.columns = [{ width: 36 }, { width: 100 }];
  sheet.addRow(["Lingid ala korraldajale"]);
  sheet.mergeCells("A1:B1");
  sheet.getRow(1).font = { bold: true, size: 18, color: { argb: "FF082744" } };
  sheet.getRow(1).height = 30;
  sheet.addRow([data.eventName]);
  sheet.mergeCells("A2:B2");
  sheet.getRow(2).alignment = { wrapText: true, vertical: "middle" };
  sheet.getRow(2).height = Math.max(
    24,
    Math.ceil(data.eventName.length / 100) * 16,
  );
  sheet.addRow([]);
  sheet.addRow(headers);
  sheet.getRow(4).height = 26;
  sheet.getRow(4).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(4).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF082744" },
  };
  data.rows.forEach((item, i) => {
    const row = sheet.addRow([
      item.name,
      { text: item.url, hyperlink: item.url },
    ]);
    row.height = Math.max(
      34,
      Math.max(
        Math.ceil(item.name.length / 30),
        Math.ceil(item.url.length / 88),
      ) *
        16 +
        12,
    );
    row.eachCell((cell) => {
      cell.alignment = { vertical: "middle", wrapText: true, indent: 1 };
      cell.font = {
        name: "Calibri",
        size: 11,
        color: { argb: Number(cell.col) === 2 ? "FF007D86" : "FF082744" },
      };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: i % 2 ? "FFF1F6F7" : "FFFFFFFF" },
      };
      cell.border = { bottom: { style: "thin", color: { argb: "FFD5DFE3" } } };
    });
  });
  sheet.autoFilter = "A4:B4";
  return book.xlsx.writeBuffer();
}

export async function createOrganizerLinksDocx(data: OrganizerLinksExport) {
  const cell = (
    text: string,
    index: number,
    header = false,
    shade = "FFFFFF",
    url?: string,
  ) =>
    new TableCell({
      width: { size: index === 0 ? 2800 : 6800, type: WidthType.DXA },
      shading: { fill: header ? "082744" : shade },
      margins: { top: 140, bottom: 140, left: 160, right: 160 },
      children: [
        new Paragraph({
          children: [
            url
              ? new ExternalHyperlink({
                  link: url,
                  children: [
                    new TextRun({ text, color: "007D86", underline: {} }),
                  ],
                })
              : new TextRun({
                  text,
                  bold: header,
                  color: header ? "FFFFFF" : "082744",
                }),
          ],
        }),
      ],
    });
  const doc = new Document({
    styles: { default: { document: { run: { font: "Calibri", size: 22 } } } },
    sections: [
      {
        properties: {
          page: { margin: { top: 720, bottom: 720, left: 720, right: 720 } },
        },
        children: [
          new Paragraph({
            children: [
              new TextRun({
                text: "Lingid ala korraldajale",
                bold: true,
                size: 36,
                color: "082744",
              }),
            ],
            spacing: { after: 120 },
          }),
          new Paragraph({ text: data.eventName, spacing: { after: 280 } }),
          new Table({
            width: { size: 9600, type: WidthType.DXA },
            columnWidths: [2800, 6800],
            layout: TableLayoutType.FIXED,
            rows: [
              new TableRow({
                tableHeader: true,
                children: headers.map((h, i) => cell(h, i, true)),
              }),
              ...data.rows.map(
                (row, i) =>
                  new TableRow({
                    cantSplit: true,
                    children: [
                      cell(row.name, 0, false, i % 2 ? "F1F6F7" : "FFFFFF"),
                      cell(
                        row.url,
                        1,
                        false,
                        i % 2 ? "F1F6F7" : "FFFFFF",
                        row.url,
                      ),
                    ],
                  }),
              ),
            ],
          }),
        ],
      },
    ],
  });
  return Packer.toBuffer(doc);
}

export async function createOrganizerLinksPdf(data: OrganizerLinksExport) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.03, 0.15, 0.27);
  // Standard PDF fonts cover Estonian; replace unsupported glyphs instead of failing the entire export.
  const safe = (text: string) =>
    [...text]
      .map((char) => {
        try {
          font.encodeText(char);
          return char;
        } catch {
          return "?";
        }
      })
      .join("");
  const wrap = (text: string, width: number, size = 10) => {
    const lines: string[] = [];
    let line = "";
    for (const char of safe(text)) {
      if (line && font.widthOfTextAtSize(line + char, size) > width) {
        lines.push(line);
        line = "";
      }
      line += char;
    }
    lines.push(line);
    return lines;
  };
  let page = doc.addPage([595.28, 841.89]);
  let y = 0;
  const heading = () => {
    page.drawText("Lingid ala korraldajale", {
      x: 36,
      y: 797,
      size: 19,
      font: bold,
      color: ink,
    });
    y = 772;
    for (const line of wrap(data.eventName, 520, 11)) {
      page.drawText(line, { x: 36, y, size: 11, font, color: ink });
      y -= 15;
    }
    y -= 12;
    page.drawRectangle({
      x: 36,
      y: y - 28,
      width: 523,
      height: 28,
      color: ink,
    });
    headers.forEach((h, i) =>
      page.drawText(h, {
        x: i ? 204 : 44,
        y: y - 18,
        size: 10,
        font: bold,
        color: rgb(1, 1, 1),
      }),
    );
    y -= 28;
  };
  heading();
  for (const [i, row] of data.rows.entries()) {
    const name = wrap(row.name, 144),
      link = wrap(row.url, 347);
    const count = Math.max(name.length, link.length);
    let offset = 0;
    while (offset < count) {
      if (y < 80) {
        page = doc.addPage([595.28, 841.89]);
        heading();
      }
      const lines = Math.min(
        count - offset,
        Math.max(1, Math.floor((y - 52 - 18) / 14)),
      );
      const height = lines * 14 + 18;
      page.drawRectangle({
        x: 36,
        y: y - height,
        width: 523,
        height,
        color: i % 2 ? rgb(0.945, 0.965, 0.97) : rgb(1, 1, 1),
        borderColor: rgb(0.82, 0.87, 0.89),
        borderWidth: 0.5,
      });
      page.drawLine({
        start: { x: 196, y },
        end: { x: 196, y: y - height },
        thickness: 0.5,
        color: rgb(0.82, 0.87, 0.89),
      });
      name
        .slice(offset, offset + lines)
        .forEach((text, j) =>
          page.drawText(text, {
            x: 44,
            y: y - 19 - j * 14,
            size: 10,
            font,
            color: ink,
          }),
        );
      link
        .slice(offset, offset + lines)
        .forEach((text, j) =>
          page.drawText(text, {
            x: 204,
            y: y - 19 - j * 14,
            size: 10,
            font,
            color: rgb(0, 0.45, 0.49),
          }),
        );
      const annotation = doc.context.register(
        doc.context.obj({
          Type: "Annot",
          Subtype: "Link",
          Rect: [200, y - height, 559, y],
          Border: [0, 0, 0],
          A: { Type: "Action", S: "URI", URI: PDFString.of(row.url) },
        }),
      );
      page.node.addAnnot(annotation);
      y -= height;
      offset += lines;
    }
  }
  doc
    .getPages()
    .forEach((p, i, pages) =>
      p.drawText(`${i + 1} / ${pages.length}`, {
        x: 520,
        y: 26,
        size: 9,
        font,
        color: ink,
      }),
    );
  doc.setTitle(`${data.eventName} - lingid ala korraldajale`);
  return doc.save();
}
