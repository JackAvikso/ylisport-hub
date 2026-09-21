import { describe, expect, it } from "vitest";
import { numberedColumns } from "./service";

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
