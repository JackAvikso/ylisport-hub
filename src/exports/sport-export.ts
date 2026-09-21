import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { formatCentiseconds } from "@/domain/results-ranking";
import { formatPlace } from "@/domain/scoring";
import type { SportResultData } from "@/results/service";
import { resultText } from "@/components/public-result-table";

type Data = NonNullable<SportResultData>;
type FlatRow = {
  category: string;
  place: string;
  id: string;
  name: string;
  sex: string;
  institution: string;
  representedInstitution: string;
  team: string;
  points: string;
  time: string;
  result: string;
  performance: string;
  status: string;
  start: string;
  finish: string;
  warnings: string;
};

function numeric(value: string | null): string {
  return value == null
    ? ""
    : new Intl.NumberFormat("et-EE", { maximumFractionDigits: 2 }).format(
        Number(value),
      );
}

export function flattenSportResults(data: Data): FlatRow[] {
  const rows: FlatRow[] = [];
  for (const category of ["M", "N", "mixed"] as const) {
    for (const ranked of data.rankedByCategory[category]) {
      const source = data.rows.find((row) => row.entry.id === ranked.entryId)!;
      const members = data.members.filter(
        (member) => member.entryId === ranked.entryId,
      );
      members.forEach((member, index) =>
        rows.push({
          category:
            category === "mixed"
              ? "Ühisarvestus"
              : category === "M"
                ? "Mehed"
                : "Naised",
          place: ranked.place ? formatPlace(ranked.place) : "",
          id: member.externalId ?? "",
          name: member.fullName ?? "",
          sex: member.sex ?? "",
          institution: member.institutionName ?? "",
          representedInstitution: source.representedInstitutionName ?? "",
          team: source.entry.teamName ?? "",
          points:
            ranked.displayStatus === "ranked"
              ? numeric(source.result.points)
              : "",
          time:
            ranked.displayStatus === "ranked"
              ? formatCentiseconds(source.result.elapsedCentiseconds)
              : "",
          result: resultText(data, ranked.entryId, ranked.displayStatus),
          performance:
            index === 0 && ranked.performancePoints != null
              ? String(ranked.performancePoints)
              : "",
          status:
            ranked.displayStatus === "ranked"
              ? "Tulemus olemas"
              : ranked.displayStatus === "missing"
                ? "Tulemus puudub"
                : ranked.displayStatus.toUpperCase(),
          start: formatCentiseconds(source.result.startCentiseconds),
          finish: formatCentiseconds(source.result.finishCentiseconds),
          warnings: source.entry.registrationWarningCodes.join(", "),
        }),
      );
    }
  }
  return rows;
}

export async function createSportXlsx(
  data: Data,
  event: { name: string; location: string | null },
  options: { operational?: boolean } = {},
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Spordiarvestus";
  const sheet = workbook.addWorksheet("Tulemused", {
    views: [{ state: "frozen", ySplit: 4 }],
  });
  sheet.addRow([event.name]);
  sheet.addRow([data.sport.name]);
  sheet.addRow([]);
  const headers = [
    "Arvestus",
    "Koht",
    "ID",
    "Nimi",
    ...(data.sport.sexMode === "mixed" ? ["Sugu"] : []),
    "Kõrgkool",
    ...(data.sport.form === "team" ? ["Esindatav kõrgkool", "Võistkond"] : []),
    ...(data.sport.resultType === "points_and_time"
      ? ["Punktid", "Aeg"]
      : data.sport.resultType === "manual_place"
        ? []
        : ["Tulemus"]),
    ...(data.sport.includeInPerformance ? ["Paremusarvestus"] : []),
    ...(options.operational
      ? [
          "Staatus",
          ...(data.sport.timeHasSeparateStart ? ["Stardiaeg", "Lõpuaeg"] : []),
          "Hoiatused",
        ]
      : []),
  ];
  sheet.addRow(headers);
  for (const row of flattenSportResults(data)) {
    sheet.addRow([
      row.category,
      row.place,
      row.id,
      row.name,
      ...(data.sport.sexMode === "mixed" ? [row.sex] : []),
      row.institution,
      ...(data.sport.form === "team"
        ? [row.representedInstitution, row.team]
        : []),
      ...(data.sport.resultType === "points_and_time"
        ? [row.points || row.result, row.time]
        : data.sport.resultType === "manual_place"
          ? []
          : [row.result]),
      ...(data.sport.includeInPerformance ? [row.performance] : []),
      ...(options.operational
        ? [
            row.status,
            ...(data.sport.timeHasSeparateStart ? [row.start, row.finish] : []),
            row.warnings,
          ]
        : []),
    ]);
  }
  sheet.mergeCells(1, 1, 1, headers.length);
  sheet.mergeCells(2, 1, 2, headers.length);
  sheet.getRow(1).font = { bold: true, size: 16, color: { argb: "FF082744" } };
  sheet.getRow(2).font = { bold: true, size: 13 };
  const header = sheet.getRow(4);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF082744" },
  };
  sheet.columns = headers.map((headerText) => ({
    width: Math.max(12, Math.min(30, headerText.length + 4)),
  }));
  sheet.autoFilter = {
    from: { row: 4, column: 1 },
    to: { row: 4, column: headers.length },
  };
  return workbook.xlsx.writeBuffer();
}

function asciiSafe(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/–/g, "-");
}

export async function createSportPdf(
  data: Data,
  event: {
    name: string;
    location: string | null;
    logoPath?: string | null;
    startsAt?: Date | null;
  },
  publicationLabel: string,
): Promise<ArrayBuffer> {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const generatedAt = new Date();
  const logoMatch = event.logoPath?.match(
    /^data:image\/(png|jpeg);base64,(.+)$/,
  );
  const logo = logoMatch
    ? logoMatch[1] === "png"
      ? await pdf.embedPng(Buffer.from(logoMatch[2], "base64"))
      : await pdf.embedJpg(Buffer.from(logoMatch[2], "base64"))
    : null;
  const flat = flattenSportResults(data);
  const pageSize: [number, number] = [841.89, 595.28];
  let page = pdf.addPage(pageSize);
  let y = 550;
  let pageNumber = 1;
  const definitions = [
    { label: "Arvestus", weight: 70, value: (row: FlatRow) => row.category },
    { label: "Koht", weight: 42, value: (row: FlatRow) => row.place },
    { label: "ID", weight: 52, value: (row: FlatRow) => row.id },
    { label: "Nimi", weight: 125, value: (row: FlatRow) => row.name },
    ...(data.sport.sexMode === "mixed"
      ? [{ label: "Sugu", weight: 34, value: (row: FlatRow) => row.sex }]
      : []),
    {
      label: "Korgkool",
      weight: 135,
      value: (row: FlatRow) => row.institution,
    },
    ...(data.sport.form === "team"
      ? [
          {
            label: "Esindatav kool",
            weight: 120,
            value: (row: FlatRow) => row.representedInstitution,
          },
          {
            label: "Voistkond",
            weight: 105,
            value: (row: FlatRow) => row.team,
          },
        ]
      : []),
    ...(data.sport.resultType === "points_and_time"
      ? [
          {
            label: "Punktid",
            weight: 62,
            value: (row: FlatRow) => row.points || row.result,
          },
          { label: "Aeg", weight: 72, value: (row: FlatRow) => row.time },
        ]
      : data.sport.resultType === "manual_place"
        ? []
        : [
            {
              label: "Tulemus",
              weight: 82,
              value: (row: FlatRow) => row.result,
            },
          ]),
    ...(data.sport.includeInPerformance
      ? [
          {
            label: "Paremus",
            weight: 58,
            value: (row: FlatRow) => row.performance,
          },
        ]
      : []),
  ];
  const totalWeight = definitions.reduce(
    (sum, column) => sum + column.weight,
    0,
  );
  const scale = 774 / totalWeight;
  const columns = definitions.map((column, index) => ({
    ...column,
    x:
      34 +
      definitions
        .slice(0, index)
        .reduce((sum, item) => sum + item.weight * scale, 0),
    width: column.weight * scale - 4,
  }));
  const drawFooter = () => {
    page.drawText(
      asciiSafe(
        `Genereeritud ${new Intl.DateTimeFormat("et-EE", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Tallinn" }).format(generatedAt)}`,
      ),
      { x: 34, y: 18, size: 7, font: regular, color: rgb(0.35, 0.4, 0.45) },
    );
    page.drawText(`Lk ${pageNumber}`, {
      x: 770,
      y: 18,
      size: 8,
      font: regular,
    });
  };
  const drawHeader = () => {
    if (logo) {
      const logoScale = Math.min(48 / logo.width, 38 / logo.height);
      page.drawImage(logo, {
        x: 756,
        y: y - 18,
        width: logo.width * logoScale,
        height: logo.height * logoScale,
      });
    }
    page.drawText(asciiSafe(event.name), {
      x: 36,
      y,
      size: 16,
      font: bold,
      color: rgb(0.03, 0.15, 0.27),
    });
    y -= 22;
    page.drawText(asciiSafe(`${data.sport.name} - ${publicationLabel}`), {
      x: 36,
      y,
      size: 12,
      font: bold,
    });
    y -= 18;
    const eventDate = event.startsAt
      ? new Intl.DateTimeFormat("et-EE", {
          dateStyle: "long",
          timeZone: "Europe/Tallinn",
        }).format(event.startsAt)
      : "";
    page.drawText(
      asciiSafe([eventDate, event.location].filter(Boolean).join(" - ")),
      { x: 36, y, size: 9, font: regular, color: rgb(0.3, 0.35, 0.4) },
    );
    y -= 24;
  };
  const drawColumns = () => {
    page.drawRectangle({
      x: 32,
      y: y - 4,
      width: 778,
      height: 18,
      color: rgb(0.03, 0.15, 0.27),
    });
    columns.forEach((column) =>
      page.drawText(column.label, {
        x: column.x,
        y,
        size: 6.8,
        font: bold,
        color: rgb(1, 1, 1),
      }),
    );
    y -= 18;
  };
  const newPage = () => {
    drawFooter();
    pageNumber += 1;
    page = pdf.addPage(pageSize);
    y = 550;
    drawHeader();
    drawColumns();
  };
  drawHeader();
  drawColumns();
  for (const row of flat) {
    if (y < 42) newPage();
    for (const column of columns) {
      let shown = asciiSafe(column.value(row));
      while (
        shown.length > 3 &&
        regular.widthOfTextAtSize(shown, 6.8) > column.width
      )
        shown = `${shown.slice(0, -4)}...`;
      page.drawText(shown, { x: column.x, y, size: 6.8, font: regular });
    }
    page.drawLine({
      start: { x: 32, y: y - 3 },
      end: { x: 810, y: y - 3 },
      thickness: 0.3,
      color: rgb(0.82, 0.85, 0.87),
    });
    y -= 15;
  }
  drawFooter();
  const bytes = await pdf.save();
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}
