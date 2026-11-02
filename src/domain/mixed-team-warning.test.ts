import { describe, it, expect } from "vitest";
import { sportInputSchema } from "./sport";
import { checkSportRegistration } from "./sport-registration-check";
import { registrationWarnings } from "./registration";
import {
  validateSportForFinalization,
  type SportResultData,
} from "@/results/service";

const sport = sportInputSchema.parse({
  name: "Tiimiala",
  startsAt: new Date(),
  form: "team",
  teamMinSize: 2,
  teamMaxSize: 4,
  sexMode: "mixed",
  resultType: "manual_place",
  allowMixedInstitutions: false,
});
const members = [
  { entryId: "e", sex: "M" as const, institutionId: "A" },
  { entryId: "e", sex: "N" as const, institutionId: "B" },
];
describe("eri kõrgkoolide pehme hoiatus", () => {
  it("ei tekita avaldamist blokeerivat seadistusviga, kuid säilitab hoiatuse", () => {
    expect(checkSportRegistration(sport, members, "A").problems).toEqual([]);
    expect(
      registrationWarnings({
        representedInstitutionId: "A",
        participantInstitutionIds: ["A", "B"],
        duplicateOnSport: false,
        overLimit: false,
      }),
    ).toEqual(["MEMBER_FROM_OTHER_INSTITUTION"]);
  });
  it("lubab lõplikult kinnitada ka vana seadistusvea märkega segatiimi", () => {
    const data = {
      sport,
      members,
      rows: [
        {
          entry: {
            id: "e",
            teamName: "Tiim",
            status: "registered",
            category: "mixed",
            representedInstitutionId: "A",
            registrationWarningCodes: [
              "MEMBER_FROM_OTHER_INSTITUTION",
              "SPORT_SETTINGS_CONFLICT",
            ],
          },
          result: {
            status: "valid",
            manualPlace: 1,
            points: null,
            elapsedCentiseconds: null,
            finalQualified: false,
          },
        },
      ],
      rankedByCategory: { M: [], N: [], mixed: [] },
    } as unknown as NonNullable<SportResultData>;
    expect(validateSportForFinalization(data)).toEqual([]);
  });
  it("säilitab eraldi määratud liikmete arvu ja naisosalejate nõuded", () => {
    const problems = checkSportRegistration(
      { ...sport, teamMinSize: 3, teamMinWomen: 2 },
      members,
      "A",
    ).problems;
    expect(problems).toHaveLength(2);
  });
});
