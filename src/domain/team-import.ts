import ExcelJS from "exceljs";
import { normalizeSportName } from "./sport";

export function availableTeamName(name: string, existing: ReadonlySet<string>) {
  if (!existing.has(normalizeSportName(name))) return { name, renamed: false };
  let replacement = "Võistkonna nimi kasutusel";
  let number = 2;
  while (existing.has(normalizeSportName(replacement)))
    replacement = `Võistkonna nimi kasutusel ${number++}`;
  return { name: replacement, renamed: true };
}

export const teamImportHeaders = [
  "ID",
  "Osaleja nimi",
  "Kõrgkool",
  "Sugu",
  "Võistlusala",
  "Võistkonna nimi",
];
export type TeamImportRow = {
  row: number;
  externalId: string;
  fullName: string;
  school: string;
  sex: "M" | "N";
  sport: string;
  team: string;
};

export async function parseTeamImport(
  input: ArrayBuffer,
): Promise<TeamImportRow[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(input);
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error("Exceli failis ei ole töölehte.");
  const norm = (value: string) =>
    value.trim().toLocaleLowerCase("et-EE").replace(/\s+/g, " ");
  for (let i = 0; i < teamImportHeaders.length; i++) {
    if (norm(sheet.getCell(1, i + 1).text) !== norm(teamImportHeaders[i]))
      throw new Error(`Veerus ${i + 1} peab olema „${teamImportHeaders[i]}“.`);
  }
  if (sheet.rowCount > 5001)
    throw new Error("Failis võib olla kuni 5000 andmerida.");
  const rows: TeamImportRow[] = [];
  for (let i = 2; i <= sheet.rowCount; i++) {
    const v = teamImportHeaders.map((_, j) =>
      sheet.getCell(i, j + 1).text.trim(),
    );
    if (v.every((x) => !x)) continue;
    if (v.some((x) => !x))
      throw new Error(`Rida ${i}: kõik väljad peavad olema täidetud.`);
    const sex = v[3].toLocaleUpperCase("et-EE");
    if (sex !== "M" && sex !== "N")
      throw new Error(`Rida ${i}: sugu peab olema M või N.`);
    if (v[0].length > 80 || v[1].length > 240 || v[5].length > 240)
      throw new Error(`Rida ${i}: andmed on liiga pikad.`);
    rows.push({
      row: i,
      externalId: v[0],
      fullName: v[1],
      school: v[2],
      sex,
      sport: v[4],
      team: v[5],
    });
  }
  if (!rows.length) throw new Error("Failis ei ole andmeridu.");
  return rows;
}
