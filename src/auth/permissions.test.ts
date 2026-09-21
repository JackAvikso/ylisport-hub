import { describe, expect, it } from "vitest";
import { actions, can } from "./permissions";

describe("rollipõhised õigused", () => {
  it("annab süsteemiadministraatorile kõik õigused", () => {
    for (const action of actions)
      expect(can("system_admin", action)).toBe(true);
  });

  it("ei luba sisestajal osalejaid muuta, ala kustutada ega auditit vaadata", () => {
    expect(can("entrant", "participant:update")).toBe(false);
    expect(can("entrant", "sport:delete")).toBe(false);
    expect(can("entrant", "audit:view")).toBe(false);
  });

  it("lubab sisestajal alasid luua ja tulemusi kinnitada", () => {
    expect(can("entrant", "sport:create")).toBe(true);
    expect(can("entrant", "result:finalize")).toBe(true);
  });

  it("piirab esindaja oma kooli registreeringutega", () => {
    expect(can("representative", "registration:manage_own_school")).toBe(true);
    expect(can("representative", "registration:manage_all")).toBe(false);
    expect(can("representative", "result:manage")).toBe(false);
  });

  it("lubab vaatajal ainult avalikku vaadet", () => {
    for (const action of actions) {
      expect(can("viewer", action)).toBe(action === "public:view");
    }
  });
});
