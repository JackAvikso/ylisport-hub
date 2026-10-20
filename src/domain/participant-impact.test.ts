import { describe, expect, it } from "vitest";
import { canRemoveTeamMember } from "./participant-impact";

describe("võistkond pärast osaleja kustutamist", () => {
  it("ei luba kustutamist, kui võistkond jääks alla ala miinimumi", () => {
    expect(canRemoveTeamMember(3, 3)).toBe(false);
    expect(canRemoveTeamMember(4, 3)).toBe(true);
  });
  it("keelab vigase liikmete arvu või miinimumi", () => {
    expect(() => canRemoveTeamMember(-1, 2)).toThrow();
    expect(() => canRemoveTeamMember(2, 1)).toThrow();
  });
});
