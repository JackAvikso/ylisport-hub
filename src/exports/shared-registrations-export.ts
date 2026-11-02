import ExcelJS from "exceljs";
import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  TextRun,
  WidthType,
  TableLayoutType,
} from "docx";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { TeamRegistrationExport } from "./registration-export";

type Person = {
  externalId: string | null;
  name: string | null;
  sex: string | null;
  institution: string | null;
};
export function registrationExportData(
  event: string,
  sport: string,
  form: "team" | "individual",
  teams: TeamRegistrationExport[],
  individuals: Person[],
) {
  const person = (p: Person | null) => [
    p?.externalId ?? "",
    p?.name ?? "",
    p?.sex ?? "",
    p?.institution ?? "",
  ];
  return {
    title: `${sport} – registreeringud`,
    event,
    count:
      form === "team"
        ? `${teams.length} võistkonda`
        : `${individuals.length} osalejat`,
    headers: [
      ...(form === "team" ? ["Võistkonna nimi", "Liikme nr"] : []),
      "Osaleja ID",
      "Osaleja nimi",
      "Sugu",
      "Kõrgkool",
    ],
    widths: form === "team" ? [155, 55, 65, 195, 45, 255] : [75, 265, 60, 370],
    rows:
      form === "team"
        ? teams.flatMap((t) =>
            (t.members.length ? t.members : [null]).map((m) => [
              t.name,
              String(m?.order ?? ""),
              ...person(m),
            ]),
          )
        : individuals.map(person),
  };
}
type Data = ReturnType<typeof registrationExportData>;
export function combineRegistrationExports(
  event: string,
  sections: Array<{ sportName: string; data: Data }>,
): Data {
  return {
    title: "Valitud alade eelregistreeringud",
    event,
    count: sections.length + " spordiala",
    headers: [
      "Spordiala",
      "Võistkonna nimi",
      "Liikme nr",
      "Osaleja ID",
      "Osaleja nimi",
      "Sugu",
      "Kõrgkool",
    ],
    widths: [115, 125, 45, 65, 170, 40, 210],
    rows: sections.flatMap(({ sportName, data }) =>
      data.rows.length
        ? data.rows.map((row) => [
            sportName,
            ...(data.headers.length === 4 ? ["", ""] : []),
            ...row,
          ])
        : [[sportName, "", "", "", "Registreeringuid veel ei ole.", "", ""]],
    ),
  };
}
export async function createSharedRegistrationsFile(
  data: Data,
  format: "xlsx" | "docx" | "pdf",
) {
  if (format === "xlsx") {
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet("Registreeringud", {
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
    sheet.columns = data.widths.map((w) => ({ width: w / 6 }));
    [data.title, data.event, data.count].forEach((s, i) => {
      sheet.addRow([s]);
      sheet.mergeCells(i + 1, 1, i + 1, data.headers.length);
      sheet.getRow(i + 1).height = 26;
    });
    sheet.getRow(1).font = { bold: true, size: 16 };
    sheet.addRow(data.headers);
    sheet.getRow(4).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet.getRow(4).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF082744" },
    };
    data.rows.forEach((values, i) => {
      const row = sheet.addRow(values);
      row.height = Math.max(
        30,
        ...values.map(
          (v, c) => Math.ceil(v.length / (data.widths[c] / 7)) * 15 + 12,
        ),
      );
      row.eachCell((cell) => {
        cell.alignment = { vertical: "middle", wrapText: true };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: i % 2 ? "FFF1F6F7" : "FFFFFFFF" },
        };
        cell.border = {
          bottom: { style: "thin", color: { argb: "FFD5DFE3" } },
        };
      });
    });
    sheet.autoFilter = {
      from: { row: 4, column: 1 },
      to: { row: 4, column: data.headers.length },
    };
    return book.xlsx.writeBuffer();
  }
  if (format === "docx") {
    const widths = data.widths.map((w) => w * 18);
    const cell = (text: string, c: number, header = false, shade = "FFFFFF") =>
      new TableCell({
        width: { size: widths[c], type: WidthType.DXA },
        shading: { fill: header ? "082744" : shade },
        margins: { top: 100, bottom: 100, left: 100, right: 100 },
        children: [
          new Paragraph({
            children: [
              new TextRun({
                text,
                bold: header,
                color: header ? "FFFFFF" : "082744",
                size: 20,
              }),
            ],
          }),
        ],
      });
    return Packer.toBuffer(
      new Document({
        sections: [
          {
            properties: {
              page: {
                size: { width: 16838, height: 11906 },
                margin: { top: 480, bottom: 480, left: 480, right: 480 },
              },
            },
            children: [
              new Paragraph({
                children: [
                  new TextRun({ text: data.title, bold: true, size: 32 }),
                ],
                spacing: { after: 120 },
              }),
              new Paragraph({
                text: `${data.event} · ${data.count}`,
                spacing: { after: 240 },
              }),
              new Table({
                width: {
                  size: widths.reduce((a, b) => a + b, 0),
                  type: WidthType.DXA,
                },
                columnWidths: widths,
                layout: TableLayoutType.FIXED,
                rows: [
                  new TableRow({
                    tableHeader: true,
                    children: data.headers.map((h, c) => cell(h, c, true)),
                  }),
                  ...data.rows.map(
                    (row, i) =>
                      new TableRow({
                        cantSplit: true,
                        children: row.map((v, c) =>
                          cell(v, c, false, i % 2 ? "F1F6F7" : "FFFFFF"),
                        ),
                      }),
                  ),
                ],
              }),
              ...(data.rows.length
                ? []
                : [new Paragraph("Registreeringuid veel ei ole.")]),
            ],
          },
        ],
      }),
    );
  }
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica),
    bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.03, 0.15, 0.27);
  const wrap = (s: string, width: number, size = 9) => {
    const lines: string[] = [];
    let line = "";
    for (let ch of s) {
      try {
        font.encodeText(ch);
      } catch {
        ch = "?";
      }
      if (line && font.widthOfTextAtSize(line + ch, size) > width) {
        lines.push(line);
        line = "";
      }
      line += ch;
    }
    lines.push(line);
    return lines;
  };
  let page = doc.addPage([842, 595]),
    y = 0;
  const heading = () => {
    y = 558;
    for (const line of wrap(data.title, 770, 17)) {
      page.drawText(line, { x: 36, y, size: 17, font: bold, color: ink });
      y -= 22;
    }
    for (const line of wrap(`${data.event} · ${data.count}`, 770, 10)) {
      page.drawText(line, { x: 36, y, size: 10, font, color: ink });
      y -= 14;
    }
    y -= 10;
    let x = 36;
    const headerLines = data.headers.map((h, c) =>
      wrap(h, data.widths[c] - 12),
    );
    const height = Math.max(...headerLines.map((l) => l.length)) * 12 + 14;
    headerLines.forEach((lines, c) => {
      page.drawRectangle({
        x,
        y: y - height,
        width: data.widths[c],
        height,
        color: ink,
      });
      lines.forEach((t, j) =>
        page.drawText(t, {
          x: x + 6,
          y: y - 15 - j * 12,
          font: bold,
          size: 9,
          color: rgb(1, 1, 1),
        }),
      );
      x += data.widths[c];
    });
    y -= height;
  };
  heading();
  for (const [i, row] of data.rows.entries()) {
    const cells = row.map((s, c) => wrap(s, data.widths[c] - 12));
    const count = Math.max(...cells.map((c) => c.length));
    let offset = 0;
    const fullHeight = count * 12 + 14;
    if (y - fullHeight < 40 && fullHeight < 400) {
      page = doc.addPage([842, 595]);
      heading();
    }
    while (offset < count) {
      if (y < 70) {
        page = doc.addPage([842, 595]);
        heading();
      }
      const n = Math.min(
        count - offset,
        Math.max(1, Math.floor((y - 54) / 12)),
      );
      const height = n * 12 + 14;
      let x = 36;
      cells.forEach((lines, c) => {
        page.drawRectangle({
          x,
          y: y - height,
          width: data.widths[c],
          height,
          color: i % 2 ? rgb(0.945, 0.965, 0.97) : rgb(1, 1, 1),
          borderColor: rgb(0.82, 0.87, 0.89),
          borderWidth: 0.5,
        });
        lines.slice(offset, offset + n).forEach((t, j) =>
          page.drawText(t, {
            x: x + 6,
            y: y - 15 - j * 12,
            size: 9,
            font,
            color: ink,
          }),
        );
        x += data.widths[c];
      });
      y -= height;
      offset += n;
    }
  }
  if (!data.rows.length)
    page.drawText("Registreeringuid veel ei ole.", {
      x: 36,
      y: y - 24,
      size: 10,
      font,
      color: ink,
    });
  doc.getPages().forEach((p, i, pages) =>
    p.drawText(`${i + 1} / ${pages.length}`, {
      x: 770,
      y: 20,
      size: 9,
      font,
      color: ink,
    }),
  );
  return doc.save();
}
