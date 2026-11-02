import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import type { AwardsData } from "@/awards/service";
import type { AwardSummaryData } from "@/awards/summary-service";
import {
  createAwardsDocx,
  createAwardsPdf,
  createAwardsXlsx,
} from "./awards-export";
import { selectAwardsForExport } from "./awards-selection";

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
    const docx = await createAwardsDocx(data);
    expect(docx.subarray(0, 4).toString("hex")).toBe("504b0304");
    expect(docx.length).toBeGreaterThan(1000);

    const selection = selectAwardsForExport(
      new Request("http://localhost/api/awards?items=sport&sort=name"),
      data,
    );
    expect(selection).not.toBeNull();
    const selectedBytes = await createAwardsXlsx(
      selection!.data,
      selection!.options,
    );
    const selectedWorkbook = new ExcelJS.Workbook();
    await selectedWorkbook.xlsx.load(selectedBytes);
    expect(selectedWorkbook.worksheets.map((sheet) => sheet.name)).toEqual([
      "Spordialad",
    ]);
    expect(
      selectAwardsForExport(
        new Request("http://localhost/api/awards?items=unknown"),
        data,
      ),
    ).toBeNull();
  });
});

it("ekspordib valitud üldarvestused ilma teiste auhinnajaotisteta", async () => {
  const data: AwardsData = {
    event: {
      id: "event",
      name: "Testüritus",
      location: null,
      startsAt: null,
      representativeAwardsLockedAt: null,
    },
    sports: [],
    publishedSportCount: 0,
    activityPublicationState: "hidden",
    activityWinners: { M: [], N: [] },
    valuableParticipants: [],
    valuableParticipantInstitutionCount: 0,
    valuableParticipantMissingInstitutions: [],
  };
  const summaries: AwardSummaryData = {
    performanceRows: [
      {
        institutionId: "school",
        institutionName: "Tartu Ülikool",
        place: "1.",
        total: 24,
      },
    ],
    performanceState: "final",
    activityRanking: {
      included: [
        {
          institutionId: "school",
          institutionName: "Tartu Ülikool",
          place: 1,
          participationCount: 20,
          participantCount: 10,
          activity: 2,
          points: 24,
        },
      ],
      outside: [],
    },
    activityState: "final",
    minimumParticipants: 10,
  };
  const selection = selectAwardsForExport(
    new Request(
      "http://localhost/api/awards?items=performance,activity-ranking",
    ),
    data,
  )!;
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(
    await createAwardsXlsx(selection.data, selection.options, summaries),
  );
  expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual([
    "Tulemusarvestus",
    "Aktiivsusarvestus",
  ]);
  expect(
    workbook.getWorksheet("Tulemusarvestus")!.getRow(2).getCell(3).value,
  ).toBe(24);
  expect(
    workbook.getWorksheet("Aktiivsusarvestus")!.getRow(2).getCell(2).value,
  ).toBe("Tartu Ülikool");
  expect(
    (await createAwardsDocx(selection.data, selection.options, summaries))
      .length,
  ).toBeGreaterThan(1000);
  expect(
    (await createAwardsPdf(selection.data, selection.options, summaries))
      .byteLength,
  ).toBeGreaterThan(1000);
});
