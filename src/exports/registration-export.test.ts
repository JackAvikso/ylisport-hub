import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { createTeamRegistrationsXlsx } from "./registration-export";

describe("team registrations Excel export", () => {
  it("keeps each team member and text ID in a filterable sheet", async () => {
    const bytes = await createTeamRegistrationsXlsx({
      eventName: "Talimängud",
      sportName: "Võrkpall",
      teams: [
        {
          id: "team-1",
          name: "Tiim A",
          members: [
            {
              order: 2,
              externalId: "00042",
              name: "Mari Maasik",
              sex: "N",
              institution: "TalTech",
            },
            {
              order: 1,
              externalId: "17",
              name: "Karl Kask",
              sex: "M",
              institution: "TÜ",
            },
          ],
        },
      ],
    });
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(bytes);
    const sheet = workbook.getWorksheet("Võistkonnad")!;
    expect(sheet.getCell("A5").value).toBe("Võistkonna nimi");
    expect(sheet.getCell("F5").value).toBe("Kõrgkool");
    expect(sheet.getCell("A6").value).toBe("Tiim A");
    expect(sheet.getCell("D6").value).toBe("Karl Kask");
    expect(sheet.getCell("C7").value).toBe("00042");
    expect(sheet.getCell("F7").value).toBe("TalTech");
    expect(sheet.getColumn(3).numFmt).toBe("@");
    expect(sheet.autoFilter).toBe("A5:F7");
  });
});
