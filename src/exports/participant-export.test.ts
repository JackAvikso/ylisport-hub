import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { createInstitutionParticipantsXlsx } from "./participant-export";

describe("kõrgkooli osalejate eksport", () => {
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
