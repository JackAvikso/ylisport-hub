import { describe, expect, it } from "vitest";
import { completeGuest, displayBirthDate, validGuestBirthDate } from "./guest";
describe("ööbija sünniaeg", () => {
  it("kontrollib kuupäeva ja ei luba tulevikku", () => {
    expect(validGuestBirthDate("2000-02-29", "2026-10-29")).toBe(true);
    expect(validGuestBirthDate("1950-01-01", "2026-10-29")).toBe(true);
    for (const value of [
      "2001-02-29",
      "2026-13-01",
      "2026-10-30",
      "29.10.2000",
      "",
      "0000-01-01",
      "1949-12-31",
    ]) {
      expect(validGuestBirthDate(value, "2026-10-29")).toBe(false);
    }
  });
  it("täidetud koht vajab nime ja sünniaega", () => {
    expect(completeGuest({ fullName: "Mari", birthDate: null })).toBe(false);
    expect(completeGuest({ fullName: " ", birthDate: "2000-01-01" })).toBe(
      false,
    );
    expect(completeGuest({ fullName: "Mari", birthDate: "2000-01-01" })).toBe(
      true,
    );
    expect(displayBirthDate("2000-01-31")).toBe("31.01.2000");
  });
});
