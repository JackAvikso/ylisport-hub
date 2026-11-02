import { describe, it, expect } from "vitest";
import { resolveTeamSchool, teamWomenError } from "./team-composition";
import { sportInputSchema } from "./sport";
describe("minimum women in teams", () => {
  it("allows an unset requirement", () =>
    expect(teamWomenError({ form: "team" }, [{ sex: "M" }])).toBeNull());
  it("requires the configured count", () => {
    const sport = { form: "team", teamMinWomen: 2 };
    expect(
      teamWomenError(sport, [{ sex: "N" }, { sex: "M" }, { sex: null }]),
    ).not.toBeNull();
    expect(
      teamWomenError(sport, [{ sex: "N" }, { sex: "N" }, { sex: "M" }]),
    ).toBeNull();
  });
  it("rejects impossible and noninteger settings", () => {
    const base = {
      name: "Test",
      startsAt: new Date(),
      sexMode: "mixed",
      form: "team",
      teamMinSize: 2,
      teamMaxSize: 5,
      resultType: "manual_place",
    };
    for (const teamMinWomen of [-1, 1.5, 6])
      expect(
        sportInputSchema.safeParse({ ...base, teamMinWomen }).success,
      ).toBe(false);
    for (const teamMinWomen of [undefined, "", 0, 2, 5])
      expect(
        sportInputSchema.safeParse({ ...base, teamMinWomen }).success,
      ).toBe(true);
  });
});

describe("team school", () => {
  it("derives a single school and allows mixed teams with a chosen school", () => {
    const sport = { form: "team", allowMixedInstitutions: false };
    expect(resolveTeamSchool(sport, [{ institutionId: "A" }], "B")).toEqual({
      institutionId: "A",
    });
    expect(
      resolveTeamSchool(
        sport,
        [{ institutionId: "A" }, { institutionId: "B" }],
        "A",
      ),
    ).toEqual({ institutionId: "A" });
  });
  it("only permits a member school for mixed teams", () => {
    const sport = { form: "team", allowMixedInstitutions: true };
    const members = [{ institutionId: "A" }, { institutionId: "B" }];
    expect(resolveTeamSchool(sport, members, "B")).toEqual({
      institutionId: "B",
    });
    expect(resolveTeamSchool(sport, members, "C").error).toBeTruthy();
    expect(resolveTeamSchool(sport, members, "").error).toBeTruthy();
    expect(
      resolveTeamSchool(sport, [{ institutionId: "A" }], "B", true).error,
    ).toBeTruthy();
  });
});
