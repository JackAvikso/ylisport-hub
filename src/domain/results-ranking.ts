import {
  scoreCombinedStages,
  type CombinedStage,
  type CombinedStageScore,
} from "./combined-stages";
import {
  assignPlaceRanges,
  calculatePerformanceAwards,
  type PlaceRange,
} from "./scoring";

export type FinalRoundResult = {
  status: "valid" | "dns";
  points: number | null;
  manualPlace: number | null;
  elapsedCentiseconds: number | null;
};

export type ResultRankingConfig = {
  hasFinalRound?: boolean;
  allowRectorDoublePoints?: boolean;
  combinedStages?: CombinedStage[] | null;
  resultType:
    | "points"
    | "manual_place"
    | "time"
    | "points_and_time"
    | "non_stop"
    | "combined_stages";
  pointsDirection: "ascending" | "descending" | null;
  timeDirection?: "ascending" | "descending" | null;
  combinedPrimary: "points" | "time" | null;
};

export type ResultCandidate = {
  finalQualified?: boolean;
  finalResult?: FinalRoundResult | null;
  entryId: string;
  isRector?: boolean;
  combinedValues?: Array<number | null> | null;
  institutionId: string | null;
  status: "missing" | "valid" | "dsq" | "dns";
  points: number | null;
  manualPlace: number | null;
  elapsedCentiseconds: number | null;
};

export type RankedResult = ResultCandidate & {
  place: PlaceRange | null;
  combinedScore?: {
    stages: CombinedStageScore[];
    totalTwice: number;
    wins: number;
  };
  performancePoints: number | null;
  rectorBonusApplied?: boolean;
  displayStatus: "ranked" | "missing" | "dsq" | "dns";
};

export function formatPerformancePoints(result: RankedResult) {
  if (result.performancePoints === null) return "";
  return `${result.performancePoints} p${result.rectorBonusApplied ? " · Rektor" : ""}`;
}

export function hasCompleteResult(
  result: ResultCandidate,
  config: ResultRankingConfig,
): boolean {
  if (config.resultType === "combined_stages")
    return result.status === "valid" || result.status === "missing";
  if (result.status !== "valid") return false;
  if (config.resultType === "points" || config.resultType === "non_stop")
    return result.points != null;
  if (config.resultType === "manual_place") return result.manualPlace != null;
  if (config.resultType === "time") return result.elapsedCentiseconds != null;
  return result.points != null && result.elapsedCentiseconds != null;
}

function numericCompare(
  left: number,
  right: number,
  direction: "ascending" | "descending",
): number {
  return direction === "ascending" ? left - right : right - left;
}

function compare(
  left: ResultCandidate,
  right: ResultCandidate,
  config: ResultRankingConfig,
): number {
  if (config.resultType === "manual_place")
    return left.manualPlace! - right.manualPlace!;
  if (config.resultType === "points" || config.resultType === "non_stop")
    return numericCompare(
      left.points!,
      right.points!,
      config.pointsDirection ?? "descending",
    );
  if (config.resultType === "time")
    return numericCompare(
      left.elapsedCentiseconds!,
      right.elapsedCentiseconds!,
      config.timeDirection ?? "ascending",
    );
  if (config.combinedPrimary === "time") {
    return (
      left.elapsedCentiseconds! - right.elapsedCentiseconds! ||
      numericCompare(
        left.points!,
        right.points!,
        config.pointsDirection ?? "descending",
      )
    );
  }
  return (
    numericCompare(
      left.points!,
      right.points!,
      config.pointsDirection ?? "descending",
    ) || left.elapsedCentiseconds! - right.elapsedCentiseconds!
  );
}

function tied(
  left: ResultCandidate,
  right: ResultCandidate,
  config: ResultRankingConfig,
): boolean {
  if (config.resultType === "manual_place")
    return left.manualPlace === right.manualPlace;
  if (config.resultType === "points" || config.resultType === "non_stop")
    return left.points === right.points;
  if (config.resultType === "time")
    return left.elapsedCentiseconds === right.elapsedCentiseconds;
  return (
    left.points === right.points &&
    left.elapsedCentiseconds === right.elapsedCentiseconds
  );
}

export function finalRoundComplete(
  candidates: readonly ResultCandidate[],
  config: ResultRankingConfig,
): boolean {
  const finalists = config.hasFinalRound
    ? candidates.filter((row) => row.finalQualified)
    : [];
  return (
    finalists.length > 0 &&
    finalists.every(
      (row) =>
        row.finalResult?.status === "dns" ||
        (row.finalResult?.status === "valid" &&
          hasCompleteResult({ ...row, ...row.finalResult }, config)),
    )
  );
}

export function rankResults(
  candidates: readonly ResultCandidate[],
  config: ResultRankingConfig,
  includePerformance: boolean,
): RankedResult[] {
  const combined =
    config.resultType === "combined_stages"
      ? scoreCombinedStages(
          config.combinedStages ?? [],
          candidates.map((row) => ({
            entryId: row.entryId,
            values: row.combinedValues,
            eligible: hasCompleteResult(row, config),
          })),
        )
      : null;
  const compareCombined = (left: ResultCandidate, right: ResultCandidate) => {
    const a = combined!.get(left.entryId)!;
    const b = combined!.get(right.entryId)!;
    return b.totalTwice - a.totalTwice || b.wins - a.wins;
  };
  const finalsComplete = finalRoundComplete(candidates, config);
  const inFinal = (row: ResultCandidate) =>
    finalsComplete && row.finalQualified && row.finalResult?.status === "valid";
  const effective = (row: ResultCandidate): ResultCandidate =>
    inFinal(row) ? { ...row, ...row.finalResult! } : row;
  const rankedCandidates = candidates
    .filter((candidate) => hasCompleteResult(candidate, config))
    .sort(
      (left, right) =>
        Number(Boolean(inFinal(right))) - Number(Boolean(inFinal(left))) ||
        (combined
          ? compareCombined(left, right)
          : compare(effective(left), effective(right), config)),
    );
  const places = assignPlaceRanges(
    rankedCandidates,
    (left, right) =>
      Boolean(inFinal(left)) === Boolean(inFinal(right)) &&
      (combined
        ? compareCombined(left, right) === 0
        : tied(effective(left), effective(right), config)),
  );
  const base: RankedResult[] = rankedCandidates.map((candidate, index) => ({
    ...candidate,
    combinedScore: combined?.get(candidate.entryId),
    place:
      config.resultType === "manual_place" && !finalsComplete
        ? {
            from: candidate.manualPlace!,
            to: candidate.manualPlace! + places[index].to - places[index].from,
          }
        : places[index],
    performancePoints: null,
    displayStatus: "ranked",
  }));
  if (includePerformance) {
    const awards = calculatePerformanceAwards(
      base
        .filter(
          (
            item,
          ): item is RankedResult & {
            institutionId: string;
            place: PlaceRange;
          } => Boolean(item.institutionId && item.place),
        )
        .map((item) => ({
          entryId: item.entryId,
          institutionId: item.institutionId,
          place: item.place,
        })),
    );
    const awardMap = new Map(
      awards.map((award) => [award.entryId, award.points]),
    );
    for (const item of base) {
      const points = awardMap.get(item.entryId) ?? null;
      item.rectorBonusApplied =
        config.resultType === "combined_stages" &&
        config.allowRectorDoublePoints === true &&
        item.isRector === true &&
        points !== null;
      item.performancePoints =
        item.rectorBonusApplied && points !== null ? points * 2 : points;
    }
  }
  const missing = candidates
    .filter(
      (candidate) =>
        (!combined && candidate.status === "missing") ||
        (candidate.status === "valid" && !hasCompleteResult(candidate, config)),
    )
    .map((candidate) => ({
      ...candidate,
      place: null,
      performancePoints: null,
      displayStatus: "missing" as const,
    }));
  const dsq = candidates
    .filter((candidate) => candidate.status === "dsq")
    .map((candidate) => ({
      ...candidate,
      place: null,
      performancePoints: null,
      displayStatus: "dsq" as const,
    }));
  const dns = candidates
    .filter((candidate) => candidate.status === "dns")
    .map((candidate) => ({
      ...candidate,
      place: null,
      performancePoints: null,
      displayStatus: "dns" as const,
    }));
  return [...base, ...missing, ...dsq, ...dns];
}

export function calculateElapsed(
  startCentiseconds: number | null,
  finishCentiseconds: number | null,
  separateStart: boolean,
): number | null {
  if (finishCentiseconds == null) return null;
  if (!separateStart) return finishCentiseconds;
  if (startCentiseconds == null || finishCentiseconds < startCentiseconds)
    return null;
  return finishCentiseconds - startCentiseconds;
}

export function formatCentiseconds(total: number | null): string {
  if (total == null) return "";
  const hours = Math.floor(total / 360_000);
  const minutes = Math.floor((total % 360_000) / 6_000);
  const seconds = Math.floor((total % 6_000) / 100);
  const centiseconds = total % 100;
  return [
    hours > 0 ? `${hours}:` : "",
    hours > 0 ? String(minutes).padStart(2, "0") : String(minutes),
    ":",
    String(seconds).padStart(2, "0"),
    ",",
    String(centiseconds).padStart(2, "0"),
  ].join("");
}

export function timePartsToCentiseconds(
  hours: number,
  minutes: number,
  secondsWithHundredths: number,
): number | null {
  if (
    ![hours, minutes, secondsWithHundredths].every(Number.isFinite) ||
    hours < 0 ||
    !Number.isInteger(hours) ||
    minutes < 0 ||
    minutes >= 60 ||
    !Number.isInteger(minutes) ||
    secondsWithHundredths < 0 ||
    secondsWithHundredths >= 60
  )
    return null;
  return (
    hours * 360_000 + minutes * 6_000 + Math.round(secondsWithHundredths * 100)
  );
}
