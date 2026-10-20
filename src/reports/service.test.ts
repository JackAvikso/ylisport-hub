import { describe, expect, it } from "vitest";
import { activityCell, numberedColumns } from "./service";

describe("report columns", () => {
  it("numbers mixed and separate categories without group headings", () => {
    const columns = numberedColumns([
      { id: "a", name: "100 m", displayOrder: 1, sexMode: "separate" },
      { id: "b", name: "Võrkpall", displayOrder: 2, sexMode: "mixed" },
    ]);
    expect(columns.map((column) => column.label)).toEqual([
      "01. 100 m M",
      "02. 100 m N",
      "03. Võrkpall",
    ]);
    expect(
      columns.map(({ number, sportName, category }) => ({
        number,
        sportName,
        category,
      })),
    ).toEqual([
      { number: 1, sportName: "100 m", category: "M" },
      { number: 2, sportName: "100 m", category: "N" },
      { number: 3, sportName: "Võrkpall", category: "mixed" },
    ]);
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
