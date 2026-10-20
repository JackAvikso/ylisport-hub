import { describe, expect, it } from "vitest";
import {
  missingValuableParticipantInstitutions,
  rankActivityWinners,
  sortAwardSports,
  type AwardSport,
} from "./service";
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

  it("kuvab kümme kohta ja kaasab jagatud kümnenda koha", () => {
    const rows = Array.from({ length: 11 }, (_, index) =>
      row(String(index + 1), "M", index < 9 ? 20 - index : 10),
    );
    const winners = rankActivityWinners(rows, "M", 10);
    expect(winners).toHaveLength(11);
    expect(winners.slice(-2).map((winner) => winner.place)).toEqual([
      "10.–11.",
      "10.–11.",
    ]);
  });
});

describe("väärtuslikema osaleja täituvus", () => {
  it("tagastab ainult valikuta kõrgkoolide nimed alusnimekirja järjekorras", () => {
    expect(
      missingValuableParticipantInstitutions(
        [
          { id: "1", name: "Eesti Maaülikool" },
          { id: "2", name: "Tallinna Tehnikaülikool" },
          { id: "3", name: "Tartu Ülikool" },
        ],
        ["2"],
      ),
    ).toEqual(["Eesti Maaülikool", "Tartu Ülikool"]);
  });
});

describe("autasustamise spordialade järjestus", () => {
  const sport = (
    id: string,
    displayOrder: number,
    publishedAt: string | null,
  ): AwardSport => ({
    id,
    name: id,
    displayOrder,
    form: "individual",
    sexMode: "mixed",
    publicationState: publishedAt ? "preliminary" : "hidden",
    publishedAt: publishedAt ? new Date(publishedAt) : null,
    placements: [],
  });

  it("järjestab vaikimisi spordiala numbri järgi", () => {
    const rows = [sport("teine", 2, null), sport("esimene", 1, null)];
    expect(sortAwardSports(rows, "order").map((row) => row.id)).toEqual([
      "esimene",
      "teine",
    ]);
  });

  it("toob viimati avaldatud ala ette ja avaldamata alad lõppu", () => {
    const rows = [
      sport("vana", 1, "2026-09-20T10:00:00Z"),
      sport("avaldamata", 2, null),
      sport("uus", 3, "2026-09-20T12:00:00Z"),
    ];
    expect(sortAwardSports(rows, "updated").map((row) => row.id)).toEqual([
      "uus",
      "vana",
      "avaldamata",
    ]);
  });
});
