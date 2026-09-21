import { describe, expect, it } from "vitest";
import { activityCell, numberedColumns } from "./service";

describe("report columns", () => {
  it("numbers mixed and separate categories without group headings", () => {
    expect(
      numberedColumns([
        { id: "a", name: "100 m", displayOrder: 1, sexMode: "separate" },
        { id: "b", name: "Võrkpall", displayOrder: 2, sexMode: "mixed" },
      ]).map((column) => column.label),
    ).toEqual(["01. 100 m M", "02. 100 m N", "03. Võrkpall"]);
  });
});

describe("activity cell", () => {
  const occurrence = (status: "missing" | "valid" | "dsq" | "dns") => ({
    participantId: "participant-1",
    sportId: "sport-1",
    category: "mixed" as const,
    status,
  });

  it("counts duplicate participation only once and prefers a valid result", () => {
    expect(activityCell([occurrence("dns"), occurrence("valid")])).toBe("1");
  });

  it("counts DSQ but leaves missing participation empty", () => {
    expect(activityCell([occurrence("dsq")])).toBe("DSQ");
    expect(activityCell([occurrence("missing")])).toBeNull();
  });
});
