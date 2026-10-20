import { describe, expect, it } from "vitest";
import { duplicateParticipationIssues } from "./system-issues";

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
