import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import {
  createParticipantTemplate,
  parseParticipantWorkbook,
  PARTICIPANT_HEADERS,
} from "./participant-import";

async function workbookBuffer(
  rows: unknown[][],
  headers: readonly string[] = PARTICIPANT_HEADERS,
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Osalejad");
  sheet.addRow([...headers]);
  for (const row of rows) sheet.addRow(row);
  return workbook.xlsx.writeBuffer();
}

describe("osalejate Exceli import", () => {
  it("loeb korrektse rea ja ühtlustab soo suurtäheks", async () => {
    const result = await parseParticipantWorkbook(
      await workbookBuffer([
        ["001", "Mari Maasik", "n", "Tartu Ülikool", "Kapten"],
      ]),
    );
    expect(result.headerErrors).toEqual([]);
    expect(result.rows[0]).toMatchObject({
      externalId: "001",
      fullName: "Mari Maasik",
      sex: "N",
      institutionName: "TARTU ÜLIKOOL",
      comment: "Kapten",
      errors: [],
    });
  });

  it("korrastab nimed, ID, kooli ja kommentaari tühikud", async () => {
    const result = await parseParticipantWorkbook(
      await workbookBuffer([
        [
          " 00 1 ",
          "  mARI   maASIK-JÜRI ",
          "n",
          " tartu   ülikool ",
          "  peamine   kapten ",
        ],
      ]),
    );
    expect(result.rows[0]).toMatchObject({
      externalId: "001",
      fullName: "Mari Maasik-Jüri",
      institutionName: "TARTU ÜLIKOOL",
      comment: "peamine kapten",
    });
  });

  it("säilitab vigase rea ja kirjeldab kõiki vigu", async () => {
    const result = await parseParticipantWorkbook(
      await workbookBuffer([["", "", "X", "", ""]]),
    );
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].errors).toEqual([
      "ID puudub",
      "Nimi puudub",
      "Sugu peab olema M või N",
      "Kõrgkool puudub",
    ]);
  });

  it("märgib kõik failis korduva ID-ga read", async () => {
    const result = await parseParticipantWorkbook(
      await workbookBuffer([
        ["7", "Mari", "N", "Kool A"],
        ["7", "Jaan", "M", "Kool B"],
      ]),
    );
    expect(
      result.rows.every((row) =>
        row.errors.includes("ID kordub impordifailis"),
      ),
    ).toBe(true);
  });

  it("märgib olemasoleva ID, kuid ei katkesta importi", async () => {
    const result = await parseParticipantWorkbook(
      await workbookBuffer([["7", "Mari", "N", "Kool A"]]),
      new Set(["7"]),
    );
    expect(result.rows[0].errors).toContain("ID on juba osalejate nimekirjas");
  });

  it("annab vale veerupäise kohta arusaadava vea", async () => {
    const result = await parseParticipantWorkbook(
      await workbookBuffer([], ["Vale", "Nimi", "Sugu", "Kool", "Kommentaar"]),
    );
    expect(result.headerErrors).toHaveLength(4);
  });

  it("loob allalaaditava näidisfaili õigete päistega", async () => {
    const template = await createParticipantTemplate();
    const result = await parseParticipantWorkbook(template);
    expect(result.headerErrors).toEqual([]);
    expect(result.rows).toHaveLength(1);
  });
});
