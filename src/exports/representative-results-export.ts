import ExcelJS from "exceljs";
import type { RepresentativeResultRow } from "@/representatives/results";

export async function createRepresentativeResultsXlsx(input: {
  eventName: string;
  institutionName: string;
  rows: RepresentativeResultRow[];
}): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Ylisport Hub";
  const groups = new Map<string, RepresentativeResultRow[]>();
  for (const row of input.rows) {
    const rows = groups.get(row.sportId) ?? [];
    rows.push(row);
    groups.set(row.sportId, rows);
  }
  if (!groups.size) groups.set("empty", []);
  const usedNames = new Set<string>();
  for (const rows of groups.values()) {
    const sportName = rows[0]?.sportName ?? "Tulemused";
    const base =
      sportName
        .replace(/[\\/?:*\[\]]/g, " ")
        .replace(/^'+|'+$/g, "")
        .trim() || "Tulemused";
    let name = base.slice(0, 31);
    let suffix = 2;
    while (usedNames.has(name.toLocaleLowerCase())) {
      const tail = ` (${suffix++})`;
      name = base.slice(0, 31 - tail.length) + tail;
    }
    usedNames.add(name.toLocaleLowerCase());
    const isTeam = rows[0]?.sportForm === "team";
    const sheet = workbook.addWorksheet(name, {
      views: [{ state: "frozen", ySplit: 3 }],
    });
    const segmentCount = Math.max(
      0,
      ...rows.map((row) => row.pointSegments.length),
    );
    const headers = [
      "Koht",
      "Arvestus",
      ...(isTeam ? ["Võistkond"] : []),
      "Oma kõrgkooli osalejad",
      ...Array.from(
        { length: segmentCount },
        (_, index) => `Vahetulemus ${index + 1}`,
      ),
      ...(rows[0]?.combinedStages?.map((stage) => stage.name) ?? []),
      "Lõppskoor / tulemus",
      "Avaldamine",
    ];
    sheet.addRow([input.eventName]);
    sheet.addRow([`${input.institutionName} · ${sportName}`]);
    sheet.addRow(headers);
    for (const row of rows)
      sheet.addRow([
        row.place,
        row.category,
        ...(isTeam ? [row.teamName] : []),
        row.participants,
        ...Array.from({ length: segmentCount }, (_, index) =>
          row.pointSegments[index] == null
            ? ""
            : Number(row.pointSegments[index]),
        ),
        ...(row.combinedStages?.map((stage) => stage.result) ?? []),
        row.resultNumeric ?? row.result,
        row.publication,
      ]);
    sheet.mergeCells(1, 1, 1, headers.length);
    sheet.mergeCells(2, 1, 2, headers.length);
    sheet.getRow(1).font = { bold: true, size: 16 };
    sheet.getRow(2).font = { bold: true, size: 13 };
    sheet.getRow(3).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet.getRow(3).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF082744" },
    };
    sheet.columns = headers.map((header) => ({
      width: Math.min(36, Math.max(16, header.length + 4)),
    }));
    sheet.autoFilter = {
      from: { row: 3, column: 1 },
      to: { row: 3, column: headers.length },
    };
  }
  return workbook.xlsx.writeBuffer();
}
