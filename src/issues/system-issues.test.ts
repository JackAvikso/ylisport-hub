import { describe, expect, it } from "vitest";
import {
  duplicateParticipationIssues,
  systemIssueSubject,
} from "./system-issues";

const base = {
  eventId: "event-1",
  eventName: "Talimängud",
  sportId: "sport-1",
  sportName: "Võrkpall",
  sportForm: "team",
  participantId: "person-1",
  externalId: "42",
  fullName: "Mari Maasik",
};

describe("topeltosaluse teated", () => {
  it("loob ühe stabiilse hoiatuse, kui osaleja on kahes võistkonnas", () => {
    const rows = [
      { ...base, entryId: "team-a" },
      { ...base, entryId: "team-b" },
    ];
    const issues = duplicateParticipationIssues(rows);
    expect(issues).toHaveLength(1);
    expect(issues[0].title).toBe("Topeltosalus");
    expect(issues[0].description).toContain("2 võistkonnas");
    expect(duplicateParticipationIssues([...rows].reverse())[0].key).toBe(
      issues[0].key,
    );
  });

  it("tuvastab ka korduva individuaalregistreeringu, ent mitte ühtainsat kirjet", () => {
    expect(
      duplicateParticipationIssues([
        { ...base, sportForm: "individual", entryId: "one" },
      ]),
    ).toHaveLength(0);
    const issues = duplicateParticipationIssues([
      { ...base, sportForm: "individual", entryId: "one" },
      { ...base, sportForm: "individual", entryId: "two" },
    ]);
    expect(issues[0].description).toContain("2 registreeringus");
  });
});

describe("süsteemiteate subjekti nimetus", () => {
  it("eristab võistkonna nime registreeringust ka arhiveeritud teate tekstis", () => {
    expect(
      systemIssueSubject({
        source: "registration",
        description: "Võistkond A: Võistkonnas on teise kõrgkooli liige.",
      }),
    ).toEqual({
      label: "Võistkonna nimi",
      detail: "Võistkond A — Võistkonnas on teise kõrgkooli liige.",
    });
    expect(
      systemIssueSubject({
        source: "registration",
        description: "Osaleja: registreering on puudulik.",
      }),
    ).toEqual({ label: "Registreering", detail: "registreering on puudulik." });
  });

  it("nimetab ka muud tüüpi teated", () => {
    expect(
      systemIssueSubject({
        source: "participant-import",
        description: "Mari Maasik: Andmed vajavad kontrolli.",
      }).label,
    ).toBe("Osaleja");
    expect(
      systemIssueSubject({
        source: "duplicate",
        description: "Mari Maasik on samal alal kahes võistkonnas.",
      }).label,
    ).toBe("Osaleja");
    expect(
      systemIssueSubject({
        source: "result-import",
        description: "Vigane tulemuse väärtus.",
      }).label,
    ).toBe("Tulemuste impordirida");
  });
});
