import ExcelJS from "exceljs";
import { parseNonStopDistance } from "./non-stop";
import { timePartsToCentiseconds } from "./results-ranking";
import { timeTemplateColumns } from "./sport-template";

export type NonStopComponent = "run" | "shot" | "jump";
export const nonStopComponents: Record<
  NonStopComponent,
  { label: string; headers: string[] }
> = {
  run: {
    label: "Jooks",
    headers: [
      "ID",
      "Stardi tund",
      "Stardi minut",
      "Stardi sekund",
      "Stardi sajandik",
      "Lõpu tund",
      "Lõpu minut",
      "Lõpu sekund",
      "Lõpu sajandik",
      "Neto tund",
      "Neto minut",
      "Neto sekund",
      "Neto sajandik",
    ],
  },
  shot: { label: "Kuulitõuge", headers: ["ID", "Kuulitõuge (m)"] },
  jump: { label: "Kaugushüpe", headers: ["ID", "Kaugushüpe (m)"] },
};

export type NonStopImportRow = {
  row: number;
  id: string;
  startCentiseconds?: number | null;
  finishCentiseconds?: number | null;
  netCentiseconds?: number | null;
  centimeters?: number | null;
  error?: string;
};

function cellText(cell: ExcelJS.Cell): string {
  return cell.value == null ? "" : String(cell.text ?? cell.value).trim();
}

function parseClock(
  row: ExcelJS.Row,
  offset: number,
): number | null | undefined {
  const parts = Array.from({ length: 4 }, (_, index) =>
    cellText(row.getCell(offset + index)),
  );
  if (parts.every((part) => !part)) return null;
  if (parts.some((part) => part && !/^\d+$/.test(part))) return undefined;
  const [hour, minute, second, hundredth] = parts.map((part) =>
    Number(part || 0),
  );
  if (hour > 23 || hundredth > 99) return undefined;
  return (
    timePartsToCentiseconds(hour, minute, second + hundredth / 100) ?? undefined
  );
}

export async function parseNonStopWorkbook(
  buffer: ArrayBuffer,
  component: NonStopComponent,
): Promise<NonStopImportRow[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error("Exceli tööleht puudub.");
  const headers = nonStopComponents[component].headers;
  if (
    headers.some(
      (header, index) =>
        cellText(sheet.getRow(1).getCell(index + 1)) !== header,
    )
  )
    throw new Error(
      `Vale veerustik. Kasuta ${nonStopComponents[component].label.toLowerCase()} näidisfaili.`,
    );
  const rows: NonStopImportRow[] = [];
  const seen = new Set<string>();
  sheet.eachRow((row, number) => {
    if (number === 1) return;
    const id = cellText(row.getCell(1));
    if (
      !id &&
      headers.slice(1).every((_, index) => !cellText(row.getCell(index + 2)))
    )
      return;
    const base = { row: number, id };
    if (!id) {
      rows.push({ ...base, error: "ID puudub." });
      return;
    }
    if (seen.has(id)) {
      rows.push({ ...base, error: "Sama ID on failis mitu korda." });
      return;
    }
    seen.add(id);
    if (component === "run") {
      const startCentiseconds = parseClock(row, 2);
      const finishCentiseconds = parseClock(row, 6);
      const netCentiseconds = parseClock(row, 10);
      const hasClockPair =
        startCentiseconds != null && finishCentiseconds != null;
      const error =
        startCentiseconds === undefined || finishCentiseconds === undefined
          ? "Vigane kellaaeg."
          : (startCentiseconds == null) !== (finishCentiseconds == null)
            ? "Sisesta nii stardi- kui lõpuaeg."
            : startCentiseconds != null &&
                finishCentiseconds! <= startCentiseconds
              ? "Lõpuaeg peab olema stardiajast hilisem samal päeval."
              : !hasClockPair && netCentiseconds === undefined
                ? "Vigane netoaeg."
                : undefined;
      rows.push({
        ...base,
        startCentiseconds,
        finishCentiseconds,
        netCentiseconds,
        error,
      });
    } else {
      const centimeters = parseNonStopDistance(cellText(row.getCell(2)));
      rows.push({
        ...base,
        centimeters,
        error:
          centimeters === undefined
            ? "Kaugus peab olema meetrites kuni kahe komakohaga."
            : undefined,
      });
    }
  });
  return rows;
}

export async function createNonStopTemplate(
  component: NonStopComponent,
  rows: Array<{
    id: string;
    start: number | null;
    finish: number | null;
    net: number | null;
    centimeters: number | null;
  }>,
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(nonStopComponents[component].label, {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  const headers = nonStopComponents[component].headers;
  sheet.addRow(headers);
  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0B2A4A" },
  };
  sheet.columns = headers.map((header) => ({
    width: Math.max(14, header.length + 3),
  }));
  for (const row of rows) {
    if (component === "run") {
      const start = timeTemplateColumns("Stardi ", row.start);
      const finish = timeTemplateColumns("Lõpu ", row.finish);
      const net = timeTemplateColumns("Neto ", row.net);
      sheet.addRow(
        headers.map((header) =>
          header === "ID"
            ? row.id
            : (start[header as keyof typeof start] ??
              finish[header as keyof typeof finish] ??
              net[header as keyof typeof net] ??
              ""),
        ),
      );
    } else
      sheet.addRow([
        row.id,
        row.centimeters == null ? "" : row.centimeters / 100,
      ]);
  }
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(2, sheet.rowCount), column: headers.length },
  };
  return workbook.xlsx.writeBuffer();
}
