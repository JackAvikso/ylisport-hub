import { describe, expect, it } from "vitest";
import { canSearchParticipant, matchesParticipantSearch } from "./search";

describe("participant search", () => {
  it("matches a single digit only as a complete ID", () => {
    expect(canSearchParticipant("6")).toBe(true);
    expect(matchesParticipantSearch("6", "6", "Karin Kuus")).toBe(true);
    for (const id of ["66", "678", "5688"]) {
      expect(matchesParticipantSearch("6", id, "Karin Kuus")).toBe(false);
    }
  });

  it("matches longer IDs from the beginning", () => {
    expect(matchesParticipantSearch("66", "66", "Mari Tamm")).toBe(true);
    expect(matchesParticipantSearch("66", "667", "Mari Tamm")).toBe(true);
    expect(matchesParticipantSearch("66", "566", "Mari Tamm")).toBe(false);
  });

  it("finds names flexibly while keeping very short names out of dropdowns", () => {
    expect(canSearchParticipant("k")).toBe(false);
    expect(canSearchParticipant("ka")).toBe(true);
    expect(matchesParticipantSearch("rin", "12", "Karin Kuus")).toBe(true);
    expect(matchesParticipantSearch("ab-", "AB-123", "Karin Kuus")).toBe(true);
  });
});
