import { describe, expect, it } from "vitest";
import { rankActivityWinners } from "./service";
import type { ParticipantActivityRow } from "@/reports/service";

function row(
  externalId: string,
  sex: "M" | "N",
  total: number,
): ParticipantActivityRow {
  return {
    participantId: externalId,
    externalId,
    fullName: `Osaleja ${externalId}`,
    sex,
    institutionId: "school",
    institutionName: "Kõrgkool",
    total,
    cells: {},
  };
}

describe("autasustamise aktiivsusjärjestus", () => {
  it("järjestab sugude kaupa ja kaasab jagatud kolmanda koha kõik osalejad", () => {
    const winners = rankActivityWinners(
      [
        row("1", "M", 6),
        row("2", "M", 5),
        row("3", "M", 4),
        row("4", "M", 4),
        row("5", "M", 2),
        row("6", "N", 10),
      ],
      "M",
    );
    expect(winners.map((winner) => [winner.externalId, winner.place])).toEqual([
      ["1", "1."],
      ["2", "2."],
      ["3", "3.–4."],
      ["4", "3.–4."],
    ]);
  });

  it("ei lisa nullaktiivsusega osalejaid", () => {
    expect(rankActivityWinners([row("1", "N", 0)], "N")).toEqual([]);
  });
});
