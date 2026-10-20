import ExcelJS from "exceljs";

export const PARTICIPANT_HEADERS = [
  "ID",
  "Ees ja perenimi",
  "Sugu",
  "Kõrgkool",
  "Lisakommentaar",
] as const;

export type ParticipantImportRow = {
  rowNumber: number;
  externalId: string | null;
  fullName: string | null;
  sex: "M" | "N" | null;
  institutionName: string | null;
  comment: string | null;
  errors: string[];
};

export type ParticipantImportResult = {
  rows: ParticipantImportRow[];
  headerErrors: string[];
};

function normalizedHeader(value: string): string {
  return value.trim().toLocaleLowerCase("et-EE").replace(/\s+/g, " ");
}

function cellText(cell: ExcelJS.Cell): string {
  return cell.text.trim();
}

function compactSpaces(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

function nameCase(value: string): string {
  return compactSpaces(value)
    .toLocaleLowerCase("et-EE")
    .replace(/(^|[\s'-])\p{L}/gu, (part) => part.toLocaleUpperCase("et-EE"));
}

export async function parseParticipantWorkbook(
  input: ArrayBuffer,
  existingIds: ReadonlySet<string> = new Set(),
): Promise<ParticipantImportResult> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(input);
  const sheet = workbook.worksheets[0];
  if (!sheet)
    return {
      rows: [],
      headerErrors: ["Exceli failis ei ole ühtegi töölehte."],
    };

  const headerErrors: string[] = [];
  for (let column = 1; column <= PARTICIPANT_HEADERS.length; column += 1) {
    const actual = normalizedHeader(cellText(sheet.getCell(1, column)));
    const expected = normalizedHeader(PARTICIPANT_HEADERS[column - 1]);
    if (actual !== expected) {
      headerErrors.push(
        `Veerus ${column} peab olema „${PARTICIPANT_HEADERS[column - 1]}“.`,
      );
    }
  }

  const rows: ParticipantImportRow[] = [];
  for (let rowNumber = 2; rowNumber <= sheet.actualRowCount; rowNumber += 1) {
    const row = sheet.getRow(rowNumber);
    const raw = Array.from({ length: 5 }, (_, index) =>
      cellText(row.getCell(index + 1)),
    );
    if (raw.every((value) => value === "")) continue;

    const [
      externalIdValue,
      fullNameValue,
      rawSex,
      institutionValue,
      commentValue,
    ] = raw;
    const externalId = externalIdValue.replace(/\s+/g, "") || null;
    const fullName = nameCase(fullNameValue) || null;
    const sexValue = rawSex.toLocaleUpperCase("et-EE");
    const sex = sexValue === "M" || sexValue === "N" ? sexValue : null;
    const institutionName =
      compactSpaces(institutionValue).toLocaleUpperCase("et-EE") || null;
    const errors: string[] = [];

    if (!externalId) errors.push("ID puudub");
    if (!fullName) errors.push("Nimi puudub");
    if (!rawSex) errors.push("Sugu puudub");
    else if (!sex) errors.push("Sugu peab olema M või N");
    if (!institutionName) errors.push("Kõrgkool puudub");
    if (externalId && existingIds.has(externalId))
      errors.push("ID on juba osalejate nimekirjas");

    rows.push({
      rowNumber,
      externalId,
      fullName,
      sex,
      institutionName,
      comment: compactSpaces(commentValue) || null,
      errors,
    });
  }

  const idCounts = new Map<string, number>();
  for (const row of rows) {
    if (row.externalId)
      idCounts.set(row.externalId, (idCounts.get(row.externalId) ?? 0) + 1);
  }
  for (const row of rows) {
    if (row.externalId && (idCounts.get(row.externalId) ?? 0) > 1)
      row.errors.push("ID kordub impordifailis");
  }

  return { rows, headerErrors };
}

export async function createParticipantTemplate(): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Osalejad", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  sheet.addRow([...PARTICIPANT_HEADERS]);
  sheet.addRow(["1001", "Mari Maasik", "N", "TARTU ÜLIKOOL", ""]);
  sheet.columns = [
    { width: 16 },
    { width: 28 },
    { width: 10 },
    { width: 30 },
    { width: 34 },
  ];
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF082744" },
  };
  header.alignment = { vertical: "middle" };
  sheet.autoFilter = { from: "A1", to: "E1" };
  const bytes = await workbook.xlsx.writeBuffer();
  return bytes;
}
