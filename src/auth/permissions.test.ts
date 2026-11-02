import { describe, expect, it } from "vitest";
import { actions, can } from "./permissions";

describe("rollipõhised õigused", () => {
  it("autasustamise olekuid muudavad ainult admin ja autasustaja", () => {
    for (const role of [
      "system_admin",
      "admin",
      "entrant",
      "representative",
      "awarder",
      "director",
      "viewer",
    ] as const) {
      expect(can(role, "award:manage")).toBe(
        ["system_admin", "admin", "awarder"].includes(role),
      );
    }
  });
  it("veateateid haldab ainult admin, sisestaja ja direktor saavad vaadata", () => {
    for (const role of [
      "system_admin",
      "admin",
      "entrant",
      "director",
      "representative",
      "awarder",
      "viewer",
    ] as const) {
      expect(can(role, "issue:view")).toBe(
        ["system_admin", "admin", "entrant", "director"].includes(role),
      );
      expect(can(role, "issue:manage")).toBe(
        ["system_admin", "admin"].includes(role),
      );
    }
  });
  it("direktoril on ainult lugemis- ja ekspordiõigused", () => {
    const allowed = [
      "issue:view",
      "participant:view",
      "audit:view",
      "lodging:view",
      "export:create",
      "public:view",
      "award:view",
    ];
    for (const action of actions)
      expect(can("director", action)).toBe(allowed.includes(action));
  });
  it("autasustaja ei saa sisestamise ega halduse õigusi", () => {
    for (const action of actions)
      expect(can("awarder", action)).toBe(
        ["award:view", "award:manage", "public:view"].includes(action),
      );
  });
  it("annab süsteemiadministraatorile kõik õigused", () => {
    for (const action of actions)
      expect(can("system_admin", action)).toBe(true);
  });

  it("ei luba sisestajal osalejaid muuta ega ala kustutada", () => {
    expect(can("entrant", "participant:update")).toBe(false);
    expect(can("entrant", "sport:delete")).toBe(false);
  });

  it("lubab sisestajal alasid luua, tulemusi kinnitada ja auditit vaadata", () => {
    expect(can("entrant", "sport:create")).toBe(true);
    expect(can("entrant", "result:finalize")).toBe(true);
    expect(can("entrant", "audit:view")).toBe(true);
    expect(can("representative", "audit:view")).toBe(false);
  });

  it("eristab spordialade tulemuste ja kõrgkoolide arvestuste avaldamist", () => {
    expect(can("admin", "report:publish")).toBe(true);
    expect(can("entrant", "result:publish")).toBe(true);
    expect(can("entrant", "report:publish")).toBe(false);
    expect(can("representative", "report:publish")).toBe(false);
  });

  it("näitab majutust administraatorile ja esindajale, kuid mitte sisestajale", () => {
    expect(can("admin", "lodging:view")).toBe(true);
    expect(can("representative", "lodging:view")).toBe(true);
    expect(can("entrant", "lodging:view")).toBe(false);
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
