import { describe, expect, it } from "vitest";
import { sportTemplateHeaders } from "./sport-template";

describe("sport result template", () => {
  it("creates individual points headers", () => {
    expect(
      sportTemplateHeaders({
        name: "Kuul",
        form: "individual",
        teamMaxSize: null,
        resultType: "points",
        timeHasSeparateStart: false,
      }),
    ).toEqual(["ID", "Punktid", "Olek (tulemus/DSQ/DNS)"]);
  });

  it("creates one optional member column per team maximum", () => {
    const headers = sportTemplateHeaders({
      name: "Võrkpall",
      form: "team",
      teamMaxSize: 4,
      resultType: "manual_place",
      timeHasSeparateStart: false,
    });
    expect(headers).toEqual([
      "Võistkonna nimi",
      "Liige 1 ID",
      "Liige 2 ID",
      "Liige 3 ID",
      "Liige 4 ID",
      "Koht",
      "Olek (tulemus/DSQ/DNS)",
    ]);
  });

  it("includes points and separate start/finish fields", () => {
    expect(
      sportTemplateHeaders({
        name: "Orienteerumine",
        form: "individual",
        teamMaxSize: null,
        resultType: "points_and_time",
        timeHasSeparateStart: true,
      }),
    ).toContain("Stardi tund");
    expect(
      sportTemplateHeaders({
        name: "Orienteerumine",
        form: "individual",
        teamMaxSize: null,
        resultType: "points_and_time",
        timeHasSeparateStart: true,
      }),
    ).toContain("Punktid");
  });
});
