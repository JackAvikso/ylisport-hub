import ExcelJS from "exceljs";

export type TeamRegistrationExport = {
  id: string;
  name: string;
  members: Array<{
    order: number;
    externalId: string;
    name: string;
    sex: string;
    institution: string;
  }>;
};

export async function createTeamRegistrationsXlsx(input: {
  eventName: string;
  sportName: string;
  teams: TeamRegistrationExport[];
}): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Ylisport Hub";
  const sheet = workbook.addWorksheet("Võistkonnad", {
    views: [{ state: "frozen", ySplit: 5, showGridLines: false }],
  });
  sheet.columns = [
    { width: 30 },
    { width: 14 },
    { width: 17 },
    { width: 32 },
    { width: 12 },
    { width: 26 },
  ];
  sheet.addRow([`Võistkonnad · ${input.sportName}`]);
  sheet.mergeCells("A1:F1");
  sheet.getCell("A1").font = {
    bold: true,
    size: 16,
    color: { argb: "FF082744" },
  };
  sheet.addRow([input.eventName]);
  sheet.mergeCells("A2:F2");
  sheet.addRow([`${input.teams.length} võistkonda`]);
  sheet.mergeCells("A3:F3");
  sheet.addRow([]);
  const header = sheet.addRow([
    "Võistkonna nimi",
    "Liikme nr",
    "Osaleja ID",
    "Osaleja nimi",
    "Sugu",
    "Kõrgkool",
  ]);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF082744" },
  };
  for (const team of input.teams) {
    const members = [...team.members].sort((a, b) => a.order - b.order);
    for (const member of members.length ? members : [null]) {
      sheet.addRow([
        team.name,
        member?.order ?? "",
        member?.externalId ?? "",
        member?.name ?? "",
        member?.sex ?? "",
        member?.institution ?? "",
      ]);
    }
  }
  sheet.getColumn(3).numFmt = "@";
  sheet.autoFilter = {
    from: { row: 5, column: 1 },
    to: { row: Math.max(6, sheet.rowCount), column: 6 },
  };
  return workbook.xlsx.writeBuffer();
}
