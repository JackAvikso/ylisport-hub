import { describe, expect, it } from "vitest";
import {
  deriveEntryCategory,
  registrationAvailability,
  registrationWarnings,
} from "./registration";

describe("registration domain", () => {
  it("derives mixed and separate categories", () => {
    expect(deriveEntryCategory("mixed", ["M", "N"])).toBe("mixed");
    expect(deriveEntryCategory("separate", ["M", "M"])).toBe("M");
    expect(deriveEntryCategory("separate", ["M", "N"])).toBeNull();
  });

  it("enforces representative switches, deadline and limit", () => {
    const base = {
      role: "representative" as const,
      masterOpen: true,
      sportOpen: true,
      paused: false,
      deadline: new Date("2030-01-01"),
      now: new Date("2029-01-01"),
      lockedByOther: false,
      used: 1,
      limit: 2,
    };
    expect(registrationAvailability(base)).toEqual({
      editable: true,
      reason: "open",
    });
    expect(
      registrationAvailability({ ...base, masterOpen: false }).reason,
    ).toBe("master_closed");
    expect(registrationAvailability({ ...base, paused: true }).reason).toBe(
      "paused",
    );
    expect(registrationAvailability({ ...base, used: 2 }).reason).toBe(
      "limit_full",
    );
    expect(
      registrationAvailability({ ...base, deadline: new Date("2028-01-01") })
        .reason,
    ).toBe("deadline_passed");
  });

  it("lets staff work regardless of switches, deadline and limit", () => {
    expect(
      registrationAvailability({
        role: "entrant",
        masterOpen: false,
        sportOpen: false,
        paused: true,
        deadline: new Date(0),
        now: new Date(),
        lockedByOther: false,
        used: 10,
        limit: 0,
      }).editable,
    ).toBe(true);
  });

  it("builds non-blocking warning codes", () => {
    expect(
      registrationWarnings({
        representedInstitutionId: "a",
        participantInstitutionIds: ["a", "b"],
        duplicateOnSport: true,
        overLimit: true,
      }),
    ).toEqual([
      "MEMBER_FROM_OTHER_INSTITUTION",
      "PARTICIPANT_ALREADY_REGISTERED",
      "REGISTRATION_LIMIT_EXCEEDED",
    ]);
  });
});
