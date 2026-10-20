import { describe, expect, it } from "vitest";
import { visibleResultStatus } from "./result-workflow-status";

describe("visibleResultStatus", () => {
  it("distinguishes an unpublished pause from published preliminary results", () => {
    expect(visibleResultStatus("locked", "hidden")).toBe("in-progress");
    expect(visibleResultStatus("locked", "preliminary")).toBe("preliminary");
  });

  it("keeps final and empty results distinct", () => {
    expect(visibleResultStatus("final", "final")).toBe("final");
    expect(visibleResultStatus("empty", "hidden")).toBe("empty");
  });
});
