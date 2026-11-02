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
  resultType:
    "points" | "manual_place" | "time" | "points_and_time" | "non_stop";
  pointsDirection: "ascending" | "descending" | null;
  combinedPrimary: "points" | "time" | null;
};

export type ResultCandidate = {
  finalQualified?: boolean;
  finalResult?: FinalRoundResult | null;
  entryId: string;
  institutionId: string | null;
  status: "missing" | "valid" | "dsq" | "dns";
  points: number | null;
  manualPlace: number | null;
  elapsedCentiseconds: number | null;
};

export type RankedResult = ResultCandidate & {
  place: PlaceRange | null;
  performancePoints: number | null;
  displayStatus: "ranked" | "missing" | "dsq" | "dns";
};

export function hasCompleteResult(
  result: ResultCandidate,
  config: ResultRankingConfig,
): boolean {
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
    return left.elapsedCentiseconds! - right.elapsedCentiseconds!;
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
        compare(effective(left), effective(right), config),
    );
  const places = assignPlaceRanges(
    rankedCandidates,
    (left, right) =>
      Boolean(inFinal(left)) === Boolean(inFinal(right)) &&
      tied(effective(left), effective(right), config),
  );
  const base: RankedResult[] = rankedCandidates.map((candidate, index) => ({
    ...candidate,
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
    for (const item of base)
      item.performancePoints = awardMap.get(item.entryId) ?? null;
  }
  const missing = candidates
    .filter(
      (candidate) =>
        candidate.status === "missing" ||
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
