import ExcelJS from "exceljs";
import { combinedStageHeader, type CombinedStage } from "./combined-stages";

type SportTemplateConfig = {
  name: string;
  form: "individual" | "team";
  teamMaxSize: number | null;
  combinedStages?: CombinedStage[] | null;
  pointsSegmentsCount?: number | null;
  resultType:
    | "points"
    | "manual_place"
    | "time"
    | "points_and_time"
    | "non_stop"
    | "combined_stages";
  timeHasSeparateStart: boolean;
};

export function timeTemplateColumns(
  prefix: string,
  centiseconds: number | null,
) {
  if (centiseconds == null) return {};
  const label = (name: string) =>
    prefix
      ? `${prefix}${name}`
      : `${name[0].toLocaleUpperCase("et-EE")}${name.slice(1)}`;
  return {
    [label("tund")]: Math.floor(centiseconds / 360_000),
    [label("minut")]: Math.floor((centiseconds % 360_000) / 6_000),
    [label("sekund")]: Math.floor((centiseconds % 6_000) / 100),
    [label("sajandik")]: centiseconds % 100,
  };
}

export function sportTemplateHeaders(sport: SportTemplateConfig): string[] {
  const identity =
    sport.form === "individual"
      ? ["ID"]
      : [
          "Võistkonna nimi",
          ...Array.from(
            { length: sport.teamMaxSize ?? 2 },
            (_, index) => `Liige ${index + 1} ID`,
          ),
        ];
  const points = sport.pointsSegmentsCount
    ? Array.from(
        { length: sport.pointsSegmentsCount },
        (_, index) => `Vahetulemus ${index + 1}`,
      )
    : sport.resultType === "points" || sport.resultType === "points_and_time"
      ? ["Punktid"]
      : [];
  const place = sport.resultType === "manual_place" ? ["Koht"] : [];
  const time =
    sport.resultType === "time" || sport.resultType === "points_and_time"
      ? sport.timeHasSeparateStart
        ? [
            "Stardi tund",
            "Stardi minut",
            "Stardi sekund",
            "Stardi sajandik",
            "Lõpu tund",
            "Lõpu minut",
            "Lõpu sekund",
            "Lõpu sajandik",
          ]
        : ["Tund", "Minut", "Sekund", "Sajandik"]
      : [];
  return [
    ...identity,
    ...points,
    ...place,
    ...time,
    ...(sport.combinedStages?.map(combinedStageHeader) ?? []),
    "Olek (tulemus/DSQ/DNS)",
  ];
}

export async function createSportTemplate(
  sport: SportTemplateConfig,
  existingRows: Array<Record<string, string | number>> = [],
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Ylisport Hub";
  const sheet = workbook.addWorksheet("Tulemused", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  const headers = sportTemplateHeaders(sport);
  sheet.addRow(headers);
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0B2A4A" },
  };
  header.alignment = { vertical: "middle" };
  header.height = 24;
  sheet.columns = headers.map((text) => ({
    width: Math.max(14, Math.min(28, text.length + 3)),
  }));
  existingRows.forEach((row) =>
    sheet.addRow(headers.map((header) => row[header] ?? "")),
  );
  for (
    let row = sheet.rowCount + 1;
    row <= Math.max(31, existingRows.length + 6);
    row += 1
  )
    sheet.addRow([]);
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(31, existingRows.length + 6), column: headers.length },
  };
  const bytes = await workbook.xlsx.writeBuffer();
  return bytes;
}
