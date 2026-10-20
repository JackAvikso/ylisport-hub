import { describe, expect, it } from "vitest";
import { rankMedalLeaders, type MedalFinish } from "./medal-ranking";

const finish = (
  participantId: string,
  sex: "M" | "N",
  placeFrom: 1 | 2 | 3,
): MedalFinish => ({
  participantId,
  externalId: participantId,
  fullName: `Osaleja ${participantId}`,
  sex,
  institutionName: "TÜ",
  placeFrom,
});

describe("osalejate medalite TOP", () => {
  it("loeb kõik esikolmikukohad ning annab kullale 3, hõbedale 2 ja pronksile 1 punkti", () => {
    const leaders = rankMedalLeaders(
      [
        finish("1", "M", 1),
        finish("1", "M", 2),
        finish("2", "M", 1),
        finish("3", "M", 3),
        finish("4", "N", 1),
      ],
      "M",
    );
    expect(
      leaders.map(({ participantId, gold, silver, bronze, points, place }) => ({
        participantId,
        gold,
        silver,
        bronze,
        points,
        place,
      })),
    ).toEqual([
      {
        participantId: "1",
        gold: 1,
        silver: 1,
        bronze: 0,
        points: 5,
        place: "1.",
      },
      {
        participantId: "2",
        gold: 1,
        silver: 0,
        bronze: 0,
        points: 3,
        place: "2.",
      },
      {
        participantId: "3",
        gold: 0,
        silver: 0,
        bronze: 1,
        points: 1,
        place: "3.",
      },
    ]);
    expect(rankMedalLeaders([finish("4", "N", 1)], "M")).toEqual([]);
  });

  it("jagab võrdse punktisummaga kohti ja kuvab kümnenda koha viigi", () => {
    const finishes = Array.from({ length: 11 }, (_, index) =>
      finish(String(index + 1), "N", 3),
    );
    const leaders = rankMedalLeaders(finishes, "N");
    expect(leaders).toHaveLength(11);
    expect(leaders.every((leader) => leader.place === "1.–11.")).toBe(true);
  });
});
