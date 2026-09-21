import { describe, expect, it } from "vitest";
import {
  formatEstonianDateTimeLocal,
  parseEstonianDateTimeLocal,
} from "./datetime";

describe("Estonian local date-time", () => {
  it("parses winter time as UTC+2", () => {
    expect(parseEstonianDateTimeLocal("2026-01-10T12:30").toISOString()).toBe(
      "2026-01-10T10:30:00.000Z",
    );
  });

  it("parses summer time as UTC+3", () => {
    expect(parseEstonianDateTimeLocal("2026-07-10T12:30").toISOString()).toBe(
      "2026-07-10T09:30:00.000Z",
    );
  });

  it("round-trips a valid instant", () => {
    const value = new Date("2026-04-14T09:15:00.000Z");
    expect(
      parseEstonianDateTimeLocal(formatEstonianDateTimeLocal(value)),
    ).toEqual(value);
  });

  it("rejects malformed input", () => {
    expect(parseEstonianDateTimeLocal("not-a-date").getTime()).toBeNaN();
    expect(parseEstonianDateTimeLocal("2026-13-32T25:90").getTime()).toBeNaN();
  });
});
