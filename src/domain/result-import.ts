import ExcelJS from "exceljs";
import {
  combinedStageHeader,
  parseCombinedStageValue,
  type CombinedStage,
} from "./combined-stages";
import { timePartsToCentiseconds } from "./results-ranking";
import { parsePointSegments } from "./point-segments";

export type ResultImportConfig = {
  form: "individual" | "team";
  teamMaxSize: number | null;
  teamMinSize?: number | null;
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

export type ParsedResultRow = {
  sourceRow: number;
  externalId: string | null;
  teamName: string | null;
  memberExternalIds: string[];
  status: "missing" | "valid" | "dsq" | "dns";
  points: number | null;
  combinedValues?: Array<number | null> | null;
  pointSegments: Array<string | null> | null;
  manualPlace: number | null;
  startCentiseconds: number | null;
  finishCentiseconds: number | null;
  errors: string[];
  rawData: Record<string, unknown>;
};

function text(cell: ExcelJS.Cell | undefined): string {
  if (!cell || cell.value == null) return "";
  return String(cell.text ?? cell.value).trim();
}

function numeric(value: string): number | null {
  if (!value) return null;
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

function parseTime(
  row: ExcelJS.Row,
  columns: Map<string, number>,
  prefix: "Stardi" | "Lõpu" | "",
): number | null | undefined {
  const label = (name: string) =>
    prefix
      ? `${prefix} ${name}`
      : `${name[0].toLocaleUpperCase("et-EE")}${name.slice(1)}`;
  const value = (header: string) => {
    const column = columns.get(header);
    return column ? text(row.getCell(column)) : "";
  };
  const hour = value(label("tund"));
  const minute = value(label("minut"));
  const secondColumn = columns.has(label("sekund"));
  const second = secondColumn ? value(label("sekund")) : "";
  const hundredth = value(label("sajandik"));
  if (!hour && !minute && !second && !hundredth) return null;
  const parsedSecond = Number((second || "0").replace(",", "."));
  const parsedHundredth = Number((hundredth || "0").replace(",", "."));
  if (
    secondColumn &&
    (!Number.isInteger(parsedSecond) ||
      !Number.isInteger(parsedHundredth) ||
      parsedHundredth < 0 ||
      parsedHundredth > 99)
  )
    return undefined;
  const parsed = timePartsToCentiseconds(
    Number(hour || 0),
    Number(minute || 0),
    secondColumn ? parsedSecond + parsedHundredth / 100 : parsedHundredth,
  );
  return parsed == null ? undefined : parsed;
}

export async function parseResultWorkbook(
  input: ArrayBuffer,
  config: ResultImportConfig,
): Promise<{ rows: ParsedResultRow[]; headerErrors: string[] }> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(input);
  const sheet = workbook.worksheets[0];
  if (!sheet) return { rows: [], headerErrors: ["Failis puudub tööleht."] };
  const columns = new Map<string, number>();
  sheet.getRow(1).eachCell((cell, column) => columns.set(text(cell), column));
  const headerErrors: string[] = [];
  if (config.form === "individual" && !columns.has("ID"))
    headerErrors.push("Puudub veerg ID.");
  if (config.form === "team" && !columns.has("Võistkonna nimi"))
    headerErrors.push("Puudub veerg Võistkonna nimi.");
  const memberColumns = [...columns.entries()]
    .filter(([header]) => /^Liige \d+ ID$/.test(header))
    .sort((left, right) => left[1] - right[1]);
  if (config.form === "team" && memberColumns.length === 0)
    headerErrors.push("Puuduvad liikmete ID veerud.");
  if (config.pointsSegmentsCount)
    for (let index = 1; index <= config.pointsSegmentsCount; index += 1)
      if (!columns.has(`Vahetulemus ${index}`))
        headerErrors.push(`Puudub veerg Vahetulemus ${index}.`);
  const stageHeaders = config.combinedStages?.map((stage, index) => {
    const header = combinedStageHeader(stage, index);
    const legacy = combinedStageHeader({ ...stage, name: undefined }, index);
    return columns.has(header) ? header : columns.has(legacy) ? legacy : header;
  });
  stageHeaders?.forEach((header) => {
    if (!columns.has(header)) headerErrors.push("Puudub veerg " + header + ".");
  });
  const rows: ParsedResultRow[] = [];
  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const row = sheet.getRow(rowNumber);
    if (!row.hasValues) continue;
    const value = (header: string) => {
      const column = columns.get(header);
      return column ? text(row.getCell(column)) : "";
    };
    const externalId =
      config.form === "individual" ? value("ID") || null : null;
    const teamName =
      config.form === "team" ? value("Võistkonna nimi") || null : null;
    const allMemberIds = memberColumns
      .map(([, column]) => text(row.getCell(column)))
      .filter(Boolean);
    const memberExternalIds = allMemberIds.slice(0, config.teamMaxSize ?? 0);
    const errors: string[] = [];
    if (config.form === "individual" && !externalId) errors.push("ID puudub.");
    if (config.form === "team" && !teamName)
      errors.push("Võistkonna nimi puudub.");
    if (
      config.form === "team" &&
      allMemberIds.length > (config.teamMaxSize ?? 0)
    )
      errors.push(`Liikmeid on üle lubatud maksimumi ${config.teamMaxSize}.`);
    if (
      config.form === "team" &&
      memberExternalIds.length < (config.teamMinSize ?? 2)
    )
      errors.push(
        `Võistkonnas peab olema vähemalt ${config.teamMinSize ?? 2} liiget.`,
      );
    if (new Set(memberExternalIds).size !== memberExternalIds.length)
      errors.push("Sama liige kordub võistkonnas.");
    const statusText = (
      value("Olek (tulemus/DSQ/DNS)") || "tulemus"
    ).toLocaleLowerCase("et-EE");
    const requestedStatus =
      statusText === "dsq"
        ? "dsq"
        : statusText === "dns"
          ? "dns"
          : statusText === "puudub"
            ? "missing"
            : "valid";
    const parsedSegments = config.pointsSegmentsCount
      ? parsePointSegments(
          Array.from({ length: config.pointsSegmentsCount }, (_, index) =>
            value(`Vahetulemus ${index + 1}`),
          ),
        )
      : null;
    if (config.pointsSegmentsCount && !parsedSegments)
      errors.push("Vahetulemus ei ole korrektne arv.");
    const points = config.pointsSegmentsCount
      ? parsedSegments?.total == null
        ? null
        : Number(parsedSegments.total)
      : numeric(value("Punktid"));
    const manualPlace = numeric(value("Koht"));
    const startCentiseconds = config.timeHasSeparateStart
      ? parseTime(row, columns, "Stardi")
      : null;
    const finishCentiseconds =
      config.resultType === "time" || config.resultType === "points_and_time"
        ? parseTime(row, columns, config.timeHasSeparateStart ? "Lõpu" : "")
        : null;
    if (points != null && Number.isNaN(points))
      errors.push("Punktid ei ole korrektne arv.");
    if (
      manualPlace != null &&
      (Number.isNaN(manualPlace) ||
        !Number.isInteger(manualPlace) ||
        manualPlace < 1)
    )
      errors.push("Koht peab olema positiivne täisarv.");
    if (startCentiseconds === undefined)
      errors.push("Stardiaeg ei ole korrektne.");
    if (finishCentiseconds === undefined)
      errors.push("Lõpuaeg ei ole korrektne.");
    const combinedValues =
      config.combinedStages?.map((stage, index) => {
        const header =
          stageHeaders?.[index] ?? combinedStageHeader(stage, index);
        const parsed = parseCombinedStageValue(value(header), stage.kind);
        if (parsed === undefined) errors.push(header + ": vigane väärtus.");
        return parsed ?? null;
      }) ?? null;
    const hasValue =
      combinedValues?.some((value) => value != null) ||
      points != null ||
      manualPlace != null ||
      startCentiseconds != null ||
      finishCentiseconds != null;
    const status =
      requestedStatus === "dsq" ||
      requestedStatus === "dns" ||
      requestedStatus === "missing"
        ? requestedStatus
        : parsedSegments && !parsedSegments.complete
          ? "missing"
          : hasValue
            ? "valid"
            : "missing";
    const rawData = Object.fromEntries(
      [...columns].map(([header, column]) => [
        header,
        text(row.getCell(column)),
      ]),
    );
    rows.push({
      sourceRow: rowNumber,
      externalId,
      teamName,
      memberExternalIds,
      status,
      points: points != null && !Number.isNaN(points) ? points : null,
      pointSegments: parsedSegments?.segments ?? null,
      combinedValues,
      manualPlace:
        manualPlace != null && Number.isInteger(manualPlace)
          ? manualPlace
          : null,
      startCentiseconds: startCentiseconds ?? null,
      finishCentiseconds: finishCentiseconds ?? null,
      errors,
      rawData,
    });
  }
  const keyCounts = new Map<string, number>();
  for (const row of rows) {
    const key =
      config.form === "individual"
        ? row.externalId
        : row.teamName?.toLocaleLowerCase("et-EE");
    if (key) keyCounts.set(key, (keyCounts.get(key) ?? 0) + 1);
  }
  for (const row of rows) {
    const key =
      config.form === "individual"
        ? row.externalId
        : row.teamName?.toLocaleLowerCase("et-EE");
    if (key && (keyCounts.get(key) ?? 0) > 1)
      row.errors.push(
        config.form === "individual"
          ? "ID kordub impordifailis."
          : "Võistkonna nimi kordub impordifailis.",
      );
  }
  return { rows, headerErrors };
}
