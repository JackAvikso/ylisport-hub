import { expect, it } from "vitest";
import { publicReportVisibility } from "./public-navigation";

it("hides unpublished aggregate reports", () => {
  expect(publicReportVisibility([])).toMatchObject({
    performance: false,
    activity: false,
  });
  expect(
    publicReportVisibility([
      { kind: "activity", state: "hidden", sportId: null },
    ]),
  ).toMatchObject({ performance: false, activity: false });
});
it("shows explicitly published reports without requiring sport results", () => {
  expect(
    publicReportVisibility([
      { kind: "activity", state: "preliminary", sportId: null },
      { kind: "performance", state: "final", sportId: null },
    ]),
  ).toMatchObject({ performance: true, activity: true });
});
it("does not confuse a sport publication with an aggregate publication", () => {
  expect(
    publicReportVisibility([
      { kind: "activity", state: "final", sportId: "sport" },
    ]),
  ).toMatchObject({ performance: false, activity: false });
});

it("keeps enabled individual TOPs visible independently of hidden summaries", () => {
  expect(
    publicReportVisibility(
      [
        { kind: "activity", state: "hidden", sportId: null },
        { kind: "performance", state: "hidden", sportId: null },
      ],
      { activity: true, podium: true },
    ),
  ).toEqual({
    activity: true,
    performance: true,
    activityTopOnly: true,
    performanceTopOnly: true,
  });
  expect(
    publicReportVisibility([], { activity: true, podium: false }),
  ).toMatchObject({
    activity: true,
    performance: false,
    activityTopOnly: true,
  });
  expect(
    publicReportVisibility(
      [{ kind: "performance", state: "final", sportId: null }],
      { activity: false, podium: true },
    ),
  ).toMatchObject({ performance: true, performanceTopOnly: false });
});
