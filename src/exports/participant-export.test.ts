import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { createInstitutionParticipantsXlsx } from "./participant-export";

describe("kõrgkooli osalejate eksport", () => {
  it("säilitab kogu ürituse ekspordis iga osaleja kõrgkooli ja tekstilise ID", async () => {
    const bytes = await createInstitutionParticipantsXlsx({
      eventName: "Üritus",
      institutionName: "Kõik ürituse osalejad",
      participants: ["Ülikool A", "Ülikool B", null].map(
        (institutionName, index) => ({
          institutionName,
          externalId: `00${index + 1}`,
          fullName: `Osaleja ${index + 1}`,
          sex: "N" as const,
          comment: "",
          hasImportError: false,
          importErrors: [],
        }),
      ),
    });
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(bytes);
    const sheet = workbook.getWorksheet("Osalejad")!;
    expect([4, 5, 6].map((row) => sheet.getRow(row).getCell(4).value)).toEqual([
      "Ülikool A",
      "Ülikool B",
      "",
    ]);
    expect(sheet.getRow(4).getCell(1).value).toBe("001");
  });
  it("ekspordib kõik alusnimekirja osalejad ja veaseisundi", async () => {
    const bytes = await createInstitutionParticipantsXlsx({
      eventName: "Testüritus",
      institutionName: "Tartu Ülikool",
      participants: [
        {
          externalId: "2",
          fullName: "Mari Maasik",
          sex: "N",
          comment: "",
          hasImportError: false,
          importErrors: [],
        },
        {
          externalId: "10",
          fullName: "Jaan Tamm",
          sex: "M",
          comment: "kontrolli",
          hasImportError: true,
          importErrors: ["Korduv ID"],
        },
      ],
    });
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(bytes);
    const sheet = workbook.getWorksheet("Osalejad")!;
    expect(sheet.getRow(4).values).toEqual([
      undefined,
      "2",
      "Mari Maasik",
      "N",
      "Tartu Ülikool",
      "",
      "Korras",
    ]);
    expect(sheet.getRow(5).getCell(6).value).toBe("Korduv ID");
  });
});
