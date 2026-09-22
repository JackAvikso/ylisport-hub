import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import type { AwardsData } from "@/awards/service";
import { createAwardsXlsx } from "./awards-export";

describe("autasustamise eksport", () => {
  it("kordab võistkonna kohta, nime ja tulemust iga liikme real", async () => {
    const data: AwardsData = {
      event: {
        id: "event",
        name: "Testüritus",
        location: null,
        startsAt: null,
        representativeAwardsLockedAt: new Date("2026-09-20T12:00:00Z"),
      },
      sports: [
        {
          id: "sport",
          name: "Võrkpall",
          displayOrder: 1,
          form: "team",
          sexMode: "mixed",
          publicationState: "final",
          publishedAt: new Date("2026-09-20T12:00:00Z"),
          placements: [
            {
              entryId: "entry",
              category: "mixed",
              place: "1.",
              teamName: "Sinised",
              representedInstitutionName: "Tartu Ülikool",
              result: "12",
              members: [
                {
                  participantId: "p1",
                  externalId: "1",
                  fullName: "Mari Maasik",
                  sex: "N",
                  institutionName: "Tartu Ülikool",
                },
                {
                  participantId: "p2",
                  externalId: "2",
                  fullName: "Jaan Tamm",
                  sex: "M",
                  institutionName: "Tartu Ülikool",
                },
              ],
            },
          ],
        },
      ],
      publishedSportCount: 1,
      activityPublicationState: "hidden",
      activityWinners: { M: [], N: [] },
      valuableParticipants: [
        {
          institutionId: "school",
          institutionName: "Tartu Ülikool",
          externalId: "1",
          fullName: "Mari Maasik",
          sex: "N",
        },
      ],
      valuableParticipantInstitutionCount: 1,
      valuableParticipantMissingInstitutions: [],
    };
    const bytes = await createAwardsXlsx(data);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(bytes);
    const sheet = workbook.getWorksheet("Spordialad")!;
    expect(sheet.getRow(3).getCell(6).value).toBe("1.");
    expect(sheet.getRow(4).getCell(6).value).toBe("1.");
    expect(sheet.getRow(3).getCell(12).value).toBe("Sinised");
    expect(sheet.getRow(4).getCell(12).value).toBe("Sinised");
    expect(sheet.getRow(3).getCell(13).value).toBe("12");
    expect(sheet.getRow(4).getCell(13).value).toBe("12");
    expect(
      workbook.getWorksheet("Väärtuslikemad")!.getRow(3).getCell(3).value,
    ).toBe("Mari Maasik");
  });
});
