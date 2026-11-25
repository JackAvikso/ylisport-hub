import type { SchoolReportRow } from "./service";
import { assignPlaceRanges, formatPlace } from "@/domain/scoring";

const PLACE_POINTS = [24, 20, 16, 14, 12, 10, 8, 6, 4, 2];

export type SchoolActivityRankingRow = {
  institutionId: string;
  institutionName: string;
  place: number;
  placeTo?: number;
  participationCount: number;
  participantCount: number;
  activity: number;
  points: number;
};

export function buildSchoolActivityRanking(
  schoolRows: SchoolReportRow[],
  participantCountBySchool: Record<string, number>,
  minimumParticipants: number,
  coefficient: number = 24,
): {
  included: SchoolActivityRankingRow[];
  outside: SchoolActivityRankingRow[];
} {
  const rows = schoolRows.map((school) => {
    const participantCount =
      participantCountBySchool[school.institutionId] ?? 0;
    return {
      institutionId: school.institutionId,
      institutionName: school.institutionName,
      participationCount: school.total,
      participantCount,
      activity: participantCount ? school.total / participantCount : 0,
    };
  });
  const collator = new Intl.Collator("et-EE", { sensitivity: "base" });
  const rank = (selection: typeof rows, outside: boolean) => {
    const sorted = selection.sort(
      (left, right) =>
        right.activity - left.activity ||
        right.participationCount - left.participationCount ||
        collator.compare(left.institutionName, right.institutionName),
    );
    const places = assignPlaceRanges(
      sorted,
      (left, right) => left.activity === right.activity,
    );
    return sorted.map((row, index) => {
      const place = places[index].from;
      return {
        ...row,
        place,
        placeTo: places[index].to,
        points: outside
          ? coefficient / 12
          : Array.from(
              { length: places[index].to - place + 1 },
              (_, offset) =>
                (PLACE_POINTS[
                  Math.min(place + offset - 1, PLACE_POINTS.length - 1)
                ] /
                  24) *
                coefficient,
            ).reduce((sum, points) => sum + points, 0) /
            (places[index].to - place + 1),
      };
    });
  };
  return {
    included: rank(
      rows.filter((row) => row.participantCount >= minimumParticipants),
      false,
    ),
    outside: rank(
      rows.filter((row) => row.participantCount < minimumParticipants),
      true,
    ),
  };
}

export function formatSchoolActivityPlace(
  row: Pick<SchoolActivityRankingRow, "place" | "placeTo">,
): string {
  return formatPlace({ from: row.place, to: row.placeTo ?? row.place });
}
