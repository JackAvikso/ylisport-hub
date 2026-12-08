import { checkSportRegistration } from "@/domain/sport-registration-check";
import { effectiveRegistrationWarnings } from "@/registration/effective-warnings";
import { asc, eq, inArray } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import {
  entries,
  entryMembers,
  institutions,
  participants,
  results,
  sports,
} from "@/db/schema";
import {
  hasCompleteResult,
  rankResults,
  type ResultCandidate,
  type ResultRankingConfig,
} from "@/domain/results-ranking";
import { validateManualPlaces } from "@/domain/scoring";

type Database = ReturnType<typeof getDatabase>;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

export type SportResultData = Awaited<ReturnType<typeof getSportResultData>>;

function candidate(row: {
  entryId: string;
  isRector?: boolean;
  combinedValues?: ResultCandidate["combinedValues"];
  institutionId: string | null;
  status: "missing" | "valid" | "dsq" | "dns";
  points: string | null;
  manualPlace: number | null;
  elapsedCentiseconds: number | null;
  finalQualified?: boolean;
  finalResult?: import("@/domain/results-ranking").FinalRoundResult | null;
}): ResultCandidate {
  return {
    finalQualified: row.finalQualified,
    finalResult: row.finalResult,
    entryId: row.entryId,
    isRector: row.isRector,
    combinedValues: row.combinedValues,
    institutionId: row.institutionId,
    status: row.status,
    points: row.points == null ? null : Number(row.points),
    manualPlace: row.manualPlace,
    elapsedCentiseconds: row.elapsedCentiseconds,
  };
}

export function rankingConfig(sport: {
  hasFinalRound?: boolean;
  allowRectorDoublePoints?: boolean;
  form?: "individual" | "team";
  resultType: ResultRankingConfig["resultType"];
  pointsDirection: ResultRankingConfig["pointsDirection"];
  timeDirection?: ResultRankingConfig["timeDirection"];
  combinedStages?: ResultRankingConfig["combinedStages"];
  combinedPrimary: ResultRankingConfig["combinedPrimary"];
}): ResultRankingConfig {
  return {
    hasFinalRound: sport.hasFinalRound,
    allowRectorDoublePoints:
      sport.form === "individual" && sport.allowRectorDoublePoints,
    resultType: sport.resultType,
    pointsDirection: sport.pointsDirection,
    timeDirection: sport.timeDirection,
    combinedStages: sport.combinedStages,
    combinedPrimary: sport.combinedPrimary,
  };
}

export async function recalculateSportRankings(
  tx: Transaction,
  sport: typeof sports.$inferSelect,
): Promise<void> {
  const rows = await tx
    .select({
      entryId: entries.id,
      entryStatus: entries.status,
      isRector: results.isRector,
      combinedValues: results.combinedValues,
      category: entries.category,
      institutionId: entries.representedInstitutionId,
      finalQualified: results.finalQualified,
      finalResult: results.finalResult,
      status: results.status,
      points: results.points,
      manualPlace: results.manualPlace,
      elapsedCentiseconds: results.elapsedCentiseconds,
    })
    .from(entries)
    .innerJoin(results, eq(results.entryId, entries.id))
    .where(eq(entries.sportId, sport.id));
  for (const category of ["M", "N", "mixed"] as const) {
    const categoryRows = rows.filter(
      (row) =>
        row.category === category &&
        (sport.resultType !== "combined_stages" ||
          row.entryStatus === "registered"),
    );
    const ranked = rankResults(
      categoryRows.map(candidate),
      rankingConfig(sport),
      sport.includeInPerformance,
    );
    for (const item of ranked)
      await tx
        .update(results)
        .set({
          ...(sport.resultType === "combined_stages"
            ? {
                points: item.combinedScore
                  ? String(item.combinedScore.totalTwice / 2)
                  : null,
              }
            : {}),
          rankFrom: item.place?.from ?? null,
          rankTo: item.place?.to ?? null,
          performancePoints:
            item.performancePoints == null
              ? null
              : item.performancePoints.toFixed(2),
          updatedAt: new Date(),
        })
        .where(eq(results.entryId, item.entryId));
  }
}

export async function getSportResultData(
  eventId: string,
  sportId: string,
  db: Pick<Database, "select"> = getDatabase(),
) {
  const [sport] = await db
    .select()
    .from(sports)
    .where(eq(sports.id, sportId))
    .limit(1);
  if (!sport || sport.eventId !== eventId) return null;
  const rawRows = await db
    .select({
      entry: entries,
      warnings: effectiveRegistrationWarnings(),
      result: results,
      representedInstitutionName: institutions.name,
      representedInstitutionShortName: institutions.shortName,
    })
    .from(entries)
    .innerJoin(results, eq(results.entryId, entries.id))
    .leftJoin(
      institutions,
      eq(institutions.id, entries.representedInstitutionId),
    )
    .where(eq(entries.sportId, sportId))
    .orderBy(asc(entries.createdAt));
  const rows = rawRows
    .filter(
      ({ entry }) =>
        sport.resultType !== "combined_stages" || entry.status === "registered",
    )
    .map(({ warnings, ...row }) => ({
      ...row,
      entry: { ...row.entry, registrationWarningCodes: warnings },
    }));
  const entryIds = rows.map((row) => row.entry.id);
  const members = entryIds.length
    ? await db
        .select({
          entryId: entryMembers.entryId,
          participantId: participants.id,
          externalId: participants.externalId,
          fullName: participants.fullName,
          sex: participants.sex,
          institutionId: participants.institutionId,
          institutionName: institutions.name,
          institutionShortName: institutions.shortName,
          memberOrder: entryMembers.memberOrder,
        })
        .from(entryMembers)
        .innerJoin(
          participants,
          eq(participants.id, entryMembers.participantId),
        )
        .leftJoin(institutions, eq(institutions.id, participants.institutionId))
        .where(inArray(entryMembers.entryId, entryIds))
        .orderBy(asc(entryMembers.memberOrder))
    : [];
  const rankedByCategory = Object.fromEntries(
    (["M", "N", "mixed"] as const).map((category) => [
      category,
      rankResults(
        rows
          .filter((row) => row.entry.category === category)
          .map((row) =>
            candidate({
              entryId: row.entry.id,
              isRector: row.result.isRector,
              combinedValues: row.result.combinedValues,
              institutionId: row.entry.representedInstitutionId,
              finalQualified: row.result.finalQualified,
              finalResult: row.result.finalResult,
              status: row.result.status,
              points: row.result.points,
              manualPlace: row.result.manualPlace,
              elapsedCentiseconds: row.result.elapsedCentiseconds,
            }),
          ),
        rankingConfig(sport),
        sport.includeInPerformance,
      ),
    ]),
  ) as Record<"M" | "N" | "mixed", ReturnType<typeof rankResults>>;
  return { sport, rows, members, rankedByCategory };
}

export function validateSportForFinalization(
  data: NonNullable<SportResultData>,
): string[] {
  const errors: string[] = [];
  const config = rankingConfig(data.sport);
  if (data.sport.combinedStages) {
    for (const [category, ranked] of Object.entries(data.rankedByCategory)) {
      for (const [index, stage] of data.sport.combinedStages.entries()) {
        if (stage.kind !== "place") continue;
        const ranges = ranked
          .flatMap((row) => {
            const score = row.combinedScore?.stages[index];
            return score?.from != null && score.to != null
              ? [{ from: score.from, to: score.to }]
              : [];
          })
          .sort((a, b) => a.from - b.from);
        let last = { from: 0, to: 0 };
        for (const range of ranges) {
          if (range.from === last.from) continue;
          if (range.from <= last.to || range.to > ranked.length) {
            const group =
              category === "M"
                ? "mehed"
                : category === "N"
                  ? "naised"
                  : "segaarvestus";
            errors.push(
              `Vahetulemus ${index + 1} (${group}): sisestatud kohad kattuvad või ületavad osalejate arvu.`,
            );
            break;
          }
          last = range;
        }
      }
    }
  }
  for (const row of data.rows) {
    if (row.entry.status !== "withdrawn")
      for (const problem of checkSportRegistration(
        data.sport,
        data.members.filter((m) => m.entryId === row.entry.id),
        row.entry.representedInstitutionId,
      ).problems)
        errors.push(`${row.entry.teamName ?? row.entry.id}: ${problem}.`);
    if (
      data.sport.hasFinalRound &&
      row.result.finalQualified &&
      !(
        row.result.finalResult?.status === "dns" ||
        (row.result.finalResult?.status === "valid" &&
          hasCompleteResult(
            {
              entryId: row.entry.id,
              institutionId: row.entry.representedInstitutionId,
              ...row.result.finalResult,
            },
            config,
          ))
      )
    ) {
      errors.push(
        `${row.entry.teamName ?? data.members.find((member) => member.entryId === row.entry.id)?.fullName ?? row.entry.id}: finaalitulemus või finaalis mitteosalemine on märkimata.`,
      );
    }
    if (row.entry.status === "incomplete")
      errors.push(
        `${row.entry.teamName ?? row.entry.id}: võistkond on pooleli.`,
      );
    if (row.entry.registrationWarningCodes.includes("INVALID_SEX_CATEGORY"))
      errors.push(
        `${row.entry.teamName ?? row.entry.id}: sooline kategooria on vigane.`,
      );
    const result = candidate({
      entryId: row.entry.id,
      institutionId: row.entry.representedInstitutionId,
      finalQualified: row.result.finalQualified,
      finalResult: row.result.finalResult,
      status: row.result.status,
      points: row.result.points,
      manualPlace: row.result.manualPlace,
      elapsedCentiseconds: row.result.elapsedCentiseconds,
    });
    if (
      data.sport.hasFinalRound &&
      row.result.finalQualified &&
      !hasCompleteResult(result, config)
    )
      errors.push(
        `${row.entry.teamName ?? row.entry.id}: finalistil peab olema täielik eelvooru tulemus.`,
      );
    if (
      result.status !== "dsq" &&
      result.status !== "dns" &&
      !hasCompleteResult(result, config)
    )
      errors.push(
        `${row.entry.teamName ?? data.members.find((member) => member.entryId === row.entry.id)?.fullName ?? row.entry.id}: tulemus on puudulik.`,
      );
  }
  if (data.sport.resultType === "manual_place") {
    for (const category of ["M", "N", "mixed"] as const) {
      const places = data.rows
        .filter(
          (row) =>
            row.entry.category === category &&
            row.result.status === "valid" &&
            row.result.manualPlace != null,
        )
        .map((row) => row.result.manualPlace!);
      const validation = validateManualPlaces(places);
      if (!validation.valid) errors.push(`${category}: ${validation.message}`);
      if (data.sport.hasFinalRound) {
        const finalPlaces = data.rows
          .filter(
            (row) =>
              row.entry.category === category &&
              row.result.finalQualified &&
              row.result.finalResult?.status === "valid",
          )
          .map((row) => row.result.finalResult!.manualPlace!);
        const finalValidation = validateManualPlaces(finalPlaces);
        if (!finalValidation.valid)
          errors.push(`${category}, finaal: ${finalValidation.message}`);
      }
    }
  }
  return errors;
}
