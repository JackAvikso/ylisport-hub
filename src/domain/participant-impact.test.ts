import { describe, expect, it } from "vitest";
import { remainingTeamAction } from "./participant-impact";

describe("võistkond pärast osaleja kustutamist", () => {
  it("kustutab liikmeteta võistkonna", () =>
    expect(remainingTeamAction(0)).toBe("delete"));
  it("märgib ühe liikmega võistkonna pooleliolevaks", () =>
    expect(remainingTeamAction(1)).toBe("incomplete"));
  it("jätab vähemalt kahe liikmega võistkonna arvestusse", () => {
    expect(remainingTeamAction(2)).toBe("registered");
    expect(remainingTeamAction(10)).toBe("registered");
  });
  it("keelab vigase liikmete arvu", () =>
    expect(() => remainingTeamAction(-1)).toThrow());
});
