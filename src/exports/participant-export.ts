import ExcelJS from "exceljs";

export async function createInstitutionParticipantsXlsx(input: {
  eventName: string;
  institutionName: string;
  participants: Array<{
    institutionName?: string | null;
    externalId: string | null;
    fullName: string | null;
    sex: "M" | "N" | null;
    comment: string | null;
    hasImportError: boolean;
    importErrors: string[];
  }>;
}): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Ylisport Hub";
  const sheet = workbook.addWorksheet("Osalejad", {
    views: [{ state: "frozen", ySplit: 3 }],
  });
  sheet.addRow([input.eventName]);
  sheet.addRow([input.institutionName]);
  sheet.addRow(["ID", "Nimi", "Sugu", "Kõrgkool", "Lisakommentaar", "Olek"]);
  for (const participant of input.participants)
    sheet.addRow([
      participant.externalId ?? "",
      participant.fullName ?? "",
      participant.sex ?? "",
      participant.institutionName === undefined
        ? input.institutionName
        : (participant.institutionName ?? ""),
      participant.comment ?? "",
      participant.hasImportError
        ? participant.importErrors.join(", ") || "Vigane"
        : "Korras",
    ]);
  sheet.mergeCells(1, 1, 1, 6);
  sheet.mergeCells(2, 1, 2, 6);
  sheet.getRow(1).font = { bold: true, size: 16 };
  sheet.getRow(2).font = { bold: true, size: 13 };
  const header = sheet.getRow(3);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF082744" },
  };
  sheet.columns = [
    { width: 14 },
    { width: 30 },
    { width: 9 },
    { width: 30 },
    { width: 34 },
    { width: 34 },
  ];
  sheet.autoFilter = { from: "A3", to: "F3" };
  return workbook.xlsx.writeBuffer();
}
