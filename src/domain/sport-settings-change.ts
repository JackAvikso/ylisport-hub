import type { SportInput } from "./sport";
import type { results } from "@/db/schema";

type Settings = Pick<
  SportInput,
  | "combinedStages"
  | "resultType"
  | "timeHasSeparateStart"
  | "pointsSegmentsCount"
  | "hasFinalRound"
>;
type Result = typeof results.$inferSelect;

/** Keep compatible measurements; never invent start times or segment scores. */
export function adaptSportResult(
  before: Settings,
  after: Settings,
  row: Result,
) {
  const next = {
    status: row.status,
    points: row.points,
    pointSegments: row.pointSegments,
    combinedValues:
      after.combinedStages?.map((stage, index) =>
        before.combinedStages?.[index]?.kind === stage.kind
          ? (row.combinedValues?.[index] ?? null)
          : null,
      ) ?? null,
    manualPlace: row.manualPlace,
    startCentiseconds: row.startCentiseconds,
    finishCentiseconds: row.finishCentiseconds,
    elapsedCentiseconds: row.elapsedCentiseconds,
    shotPutCentimeters: row.shotPutCentimeters,
    longJumpCentimeters: row.longJumpCentimeters,
    finalQualified: row.finalQualified,
    finalResult: row.finalResult,
  };
  const points =
    after.resultType === "points" || after.resultType === "points_and_time";
  const time =
    after.resultType === "time" || after.resultType === "points_and_time";
  const nonStopChanged =
    (before.resultType === "non_stop") !== (after.resultType === "non_stop");
  if (!points || nonStopChanged) next.points = null;
  if (before.resultType === "non_stop" && after.resultType === "non_stop")
    next.points = row.points;
  if (after.resultType !== "non_stop" || nonStopChanged) {
    next.shotPutCentimeters = null;
    next.longJumpCentimeters = null;
  }
  if (after.resultType !== "manual_place") next.manualPlace = null;
  if (!time) {
    next.startCentiseconds =
      next.finishCentiseconds =
      next.elapsedCentiseconds =
        null;
  } else if (after.timeHasSeparateStart && !before.timeHasSeparateStart) {
    next.startCentiseconds =
      next.finishCentiseconds =
      next.elapsedCentiseconds =
        null;
  } else if (!after.timeHasSeparateStart && before.timeHasSeparateStart) {
    next.startCentiseconds = null;
    next.finishCentiseconds = row.elapsedCentiseconds;
  }
  if (after.resultType !== "points" || !after.pointsSegmentsCount)
    next.pointSegments = null;
  else if (
    after.pointsSegmentsCount !== before.pointsSegmentsCount ||
    before.resultType !== "points"
  ) {
    next.pointSegments = null;
    next.points = null;
  }
  if (!after.hasFinalRound) {
    next.finalQualified = false;
    next.finalResult = null;
  } else if (before.resultType !== after.resultType) next.finalResult = null;
  if (after.resultType === "combined_stages") next.points = null;
  const complete =
    after.resultType === "combined_stages"
      ? next.combinedValues?.some((value) => value != null)
      : after.resultType === "manual_place"
        ? next.manualPlace != null
        : after.resultType === "time"
          ? next.elapsedCentiseconds != null
          : after.resultType === "points_and_time"
            ? next.points != null && next.elapsedCentiseconds != null
            : next.points != null;
  if (next.status === "valid" && !complete) next.status = "missing";
  const stageValuesRemoved =
    row.combinedValues?.some(
      (value, i) => value != null && next.combinedValues?.[i] == null,
    ) ?? false;
  const removed =
    stageValuesRemoved ||
    Object.entries(next).some(([key, value]) => {
      if (
        key === "combinedValues" ||
        (key === "points" && before.resultType === "combined_stages")
      )
        return false;
      const old = row[key as keyof typeof next];
      return (
        old != null && old !== false && (value === null || value === false)
      );
    });
  // A start/finish conversion preserves the actual result (duration).
  const durationOnlyConversion =
    before.resultType === after.resultType &&
    before.timeHasSeparateStart &&
    !after.timeHasSeparateStart &&
    before.hasFinalRound === after.hasFinalRound &&
    before.pointsSegmentsCount === after.pointsSegmentsCount;
  return { values: next, destructive: removed && !durationOnlyConversion };
}

export function hasEnteredResult(row: Result) {
  return (
    row.status !== "missing" ||
    row.finalQualified ||
    row.finalResult != null ||
    [
      row.points,
      row.manualPlace,
      row.startCentiseconds,
      row.finishCentiseconds,
      row.elapsedCentiseconds,
      row.shotPutCentimeters,
      row.longJumpCentimeters,
      row.pointSegments,
      row.combinedValues,
    ].some((value) => value != null)
  );
}
