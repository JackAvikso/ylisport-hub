import { and, eq, gt, inArray, lte, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDatabase } from "@/db/client";
import {
  entries,
  entryMembers,
  institutions,
  participants,
  publications,
  results,
  sports,
} from "@/db/schema";
import { formatCentiseconds } from "@/domain/results-ranking";
import { nonStopPoints } from "@/domain/non-stop";

const pointsFormat = new Intl.NumberFormat("et-EE", {
  maximumFractionDigits: 4,
});

export async function getEventPodiums(eventId: string) {
  const participantSchool = alias(institutions, "participant_school");
  const rows = await getDatabase()
    .select({
      id: entries.id,
      sportId: sports.id,
      resultType: sports.resultType,
      distanceUnit: sports.distanceUnit,
      category: entries.category,
      kind: entries.kind,
      teamName: entries.teamName,
      teamSchool: institutions.shortName,
      fullName: participants.fullName,
      school: participantSchool.shortName,
      result: results,
    })
    .from(results)
    .innerJoin(entries, eq(entries.id, results.entryId))
    .innerJoin(sports, eq(sports.id, entries.sportId))
    .leftJoin(
      publications,
      and(
        eq(publications.sportId, sports.id),
        eq(publications.eventId, eventId),
        eq(publications.kind, "sport"),
      ),
    )
    .leftJoin(
      entryMembers,
      and(eq(entryMembers.entryId, entries.id), eq(entries.kind, "individual")),
    )
    .leftJoin(participants, eq(participants.id, entryMembers.participantId))
    .leftJoin(
      participantSchool,
      eq(participantSchool.id, participants.institutionId),
    )
    .leftJoin(
      institutions,
      eq(institutions.id, entries.representedInstitutionId),
    )
    .where(
      and(
        eq(sports.eventId, eventId),
        or(
          inArray(publications.state, ["preliminary", "final"]),
          eq(sports.showLivePreliminary, true),
        ),
        eq(entries.status, "registered"),
        eq(results.status, "valid"),
        gt(results.rankFrom, 0),
        lte(results.rankFrom, 3),
      ),
    )
    .orderBy(entries.category, results.rankFrom, entries.id);

  return rows.map(({ result, ...row }) => {
    const final =
      result.finalQualified && result.finalResult?.status === "valid"
        ? result.finalResult
        : null;
    const points = final?.points ?? result.points;
    const elapsed = final?.elapsedCentiseconds ?? result.elapsedCentiseconds;
    const pointLabel =
      points === null
        ? "—"
        : `${pointsFormat.format(Number(points))} ${row.distanceUnit ?? "p"}`;
    const place = result.rankFrom!;
    return {
      id: row.id,
      sportId: row.sportId,
      isTeam: row.kind === "team",
      category: row.category,
      place,
      placeLabel:
        result.rankTo && result.rankTo !== place
          ? `${place}–${result.rankTo}`
          : String(place),
      name:
        row.kind === "team"
          ? (row.teamName ?? "Nimeta võistkond")
          : (row.fullName ?? "Nimeta osaleja"),
      school:
        row.kind === "team" ? row.teamSchool : (row.school ?? row.teamSchool),
      value:
        row.resultType === "time"
          ? formatCentiseconds(elapsed)
          : row.resultType === "points_and_time"
            ? `${pointLabel} · ${formatCentiseconds(elapsed)}`
            : row.resultType === "manual_place"
              ? `${final?.manualPlace ?? result.manualPlace ?? place}. koht`
              : row.resultType === "non_stop"
                ? pointsFormat.format(nonStopPoints(result).total) + " p"
                : pointLabel,
    };
  });
}
