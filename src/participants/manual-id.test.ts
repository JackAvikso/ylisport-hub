import { describe, expect, it } from "vitest";
import { normalizeManualParticipantId } from "./manual-id";

describe("manual participant ID", () => {
  it("treats leading zero variants as the same positive number", () => {
    expect(normalizeManualParticipantId(" 0012 ")).toBe("12");
    expect(normalizeManualParticipantId("12")).toBe("12");
  });

  it("rejects zero, text and IDs beyond the database field length", () => {
    expect(normalizeManualParticipantId("000")).toBeNull();
    expect(normalizeManualParticipantId("12A")).toBeNull();
    expect(normalizeManualParticipantId("1".repeat(81))).toBeNull();
  });
});
