import { and, asc, eq, ne } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import {
  entries,
  entryMembers,
  institutions,
  participants,
  results,
  sports,
} from "@/db/schema";
import { assignPlaceRanges, formatPlace } from "@/domain/scoring";

export type ReportColumn = {
  key: string;
  sportId: string;
  category: "M" | "N" | "mixed";
  number: number;
  sportName: string;
  label: string;
  order: number;
};
export type SchoolReportRow = {
  institutionId: string;
  institutionName: string;
  place: string;
  total: number;
  cells: Record<string, number | null>;
};
export type ParticipantActivityRow = {
  participantId: string;
  externalId: string;
  fullName: string;
  sex: "M" | "N";
  institutionId: string;
  institutionName: string;
  total: number;
  cells: Record<string, "1" | "DSQ" | "DNS" | null>;
};

export function numberedColumns(
  sportRows: Array<{
    id: string;
    name: string;
    displayOrder: number;
    sexMode: "mixed" | "separate";
  }>,
  performanceOnly = false,
  included = new Set<string>(),
): ReportColumn[] {
  const columns = sportRows.flatMap((sport) => {
    if (performanceOnly && !included.has(sport.id)) return [];
    const categories =
      sport.sexMode === "mixed" ? (["mixed"] as const) : (["M", "N"] as const);
    return categories.map((category) => ({
      key: `${sport.id}_${category}`,
      sportId: sport.id,
      category,
      sportName: sport.name,
      label: `${sport.name}${category === "mixed" ? "" : ` ${category}`}`,
      order: sport.displayOrder,
    }));
  });
  return columns.map((column, index) => ({
    ...column,
    number: index + 1,
    label: `${String(index + 1).padStart(2, "0")}. ${column.label}`,
  }));
}

function addPlaces<T extends { total: number }>(
  rows: T[],
): Array<T & { place: string }> {
  const sorted = [...rows].sort((left, right) => right.total - left.total);
  const places = assignPlaceRanges(
    sorted,
    (left, right) => left.total === right.total,
  );
  return sorted.map((row, index) => ({
    ...row,
    place: formatPlace(places[index]),
  }));
}

export async function getPerformanceReport(
  eventId: string,
  publishedSportIds?: Set<string>,
): Promise<{ columns: ReportColumn[]; rows: SchoolReportRow[] }> {
  const db = getDatabase();
  const [sportRows, institutionRows, awardRows] = await Promise.all([
    db
      .select({
        id: sports.id,
        name: sports.name,
        displayOrder: sports.displayOrder,
        sexMode: sports.sexMode,
        include: sports.includeInPerformance,
      })
      .from(sports)
      .where(eq(sports.eventId, eventId))
      .orderBy(asc(sports.displayOrder)),
    db
      .select({ id: institutions.id, name: institutions.name })
      .from(institutions)
      .where(eq(institutions.eventId, eventId))
      .orderBy(asc(institutions.name)),
    db
      .select({
        sportId: sports.id,
        category: entries.category,
        institutionId: entries.representedInstitutionId,
        points: results.performancePoints,
      })
      .from(results)
      .innerJoin(entries, eq(entries.id, results.entryId))
      .innerJoin(sports, eq(sports.id, entries.sportId))
      .where(
        and(
          eq(sports.eventId, eventId),
          eq(sports.includeInPerformance, true),
          ne(results.performancePoints, "0"),
        ),
      ),
  ]);
  const visibleSports = publishedSportIds
    ? sportRows.filter((sport) => publishedSportIds.has(sport.id))
    : sportRows;
  const included = new Set(
    visibleSports.filter((sport) => sport.include).map((sport) => sport.id),
  );
  const columns = numberedColumns(visibleSports, true, included);
  const awardsByCell = new Map(
    awardRows.map((row) => [
      `${row.sportId}_${row.category}_${row.institutionId}`,
      row.points,
    ]),
  );
  const base = institutionRows.map((institution) => {
    const cells = Object.fromEntries(
      columns.map((column) => {
        const points = awardsByCell.get(
          `${column.sportId}_${column.category}_${institution.id}`,
        );
        return [column.key, points == null ? null : Number(points)];
      }),
    );
    return {
      institutionId: institution.id,
      institutionName: institution.name,
      total: Object.values(cells).reduce<number>(
        (sum, value) => sum + (value ?? 0),
        0,
      ),
      cells,
    };
  });
  return { columns, rows: addPlaces(base) };
}

type ActivityOccurrence = {
  participantId: string;
  sportId: string;
  category: "M" | "N" | "mixed";
  status: "missing" | "valid" | "dsq" | "dns";
};

export function activityCell(
  occurrences: ActivityOccurrence[],
): "1" | "DSQ" | "DNS" | null {
  if (occurrences.some((row) => row.status === "valid")) return "1";
  if (occurrences.some((row) => row.status === "dsq")) return "DSQ";
  if (occurrences.some((row) => row.status === "dns")) return "DNS";
  return null;
}

function activityKey(
  participantId: string,
  sportId: string,
  category: "M" | "N" | "mixed",
): string {
  return `${participantId}_${sportId}_${category}`;
}

export async function getActivityReport(
  eventId: string,
  publishedSportIds?: Set<string>,
): Promise<{
  columns: ReportColumn[];
  participantRows: ParticipantActivityRow[];
  schoolRows: SchoolReportRow[];
  participantCountBySchool: Record<string, number>;
}> {
  const db = getDatabase();
  const [sportRows, participantRows, occurrenceRows, institutionRows] =
    await Promise.all([
      db
        .select({
          id: sports.id,
          name: sports.name,
          displayOrder: sports.displayOrder,
          sexMode: sports.sexMode,
        })
        .from(sports)
        .where(eq(sports.eventId, eventId))
        .orderBy(asc(sports.displayOrder)),
      db
        .select({
          id: participants.id,
          externalId: participants.externalId,
          fullName: participants.fullName,
          sex: participants.sex,
          institutionId: participants.institutionId,
          institutionName: institutions.name,
        })
        .from(participants)
        .leftJoin(institutions, eq(institutions.id, participants.institutionId))
        .where(
          and(
            eq(participants.eventId, eventId),
            eq(participants.hasImportError, false),
          ),
        ),
      db
        .select({
          participantId: entryMembers.participantId,
          sportId: entries.sportId,
          category: entries.category,
          status: results.status,
        })
        .from(entryMembers)
        .innerJoin(entries, eq(entries.id, entryMembers.entryId))
        .innerJoin(results, eq(results.entryId, entries.id))
        .innerJoin(sports, eq(sports.id, entries.sportId))
        .where(
          and(eq(sports.eventId, eventId), eq(entries.status, "registered")),
        ),
      db
        .select({ id: institutions.id, name: institutions.name })
        .from(institutions)
        .where(eq(institutions.eventId, eventId)),
    ]);
  const visibleSports = publishedSportIds
    ? sportRows.filter((sport) => publishedSportIds.has(sport.id))
    : sportRows;
  const columns = numberedColumns(visibleSports);
  const participantCountBySchool: Record<string, number> = {};
  for (const participant of participantRows) {
    if (!participant.institutionId) continue;
    participantCountBySchool[participant.institutionId] =
      (participantCountBySchool[participant.institutionId] ?? 0) + 1;
  }
  const occurrencesByCell = new Map<string, ActivityOccurrence[]>();
  for (const occurrence of occurrenceRows) {
    const key = activityKey(
      occurrence.participantId,
      occurrence.sportId,
      occurrence.category,
    );
    const existing = occurrencesByCell.get(key);
    if (existing) existing.push(occurrence);
    else occurrencesByCell.set(key, [occurrence]);
  }
  const activityFor = (participantId: string, column: ReportColumn) =>
    activityCell(
      occurrencesByCell.get(
        activityKey(participantId, column.sportId, column.category),
      ) ?? [],
    );
  const collator = new Intl.Collator("et-EE", {
    numeric: true,
    sensitivity: "base",
  });
  const individuals = participantRows
    .filter(
      (
        participant,
      ): participant is typeof participant & {
        externalId: string;
        fullName: string;
        sex: "M" | "N";
        institutionId: string;
        institutionName: string;
      } =>
        Boolean(
          participant.externalId &&
          participant.fullName &&
          participant.sex &&
          participant.institutionId &&
          participant.institutionName,
        ),
    )
    .map((participant) => {
      const cells = Object.fromEntries(
        columns.map((column) => [
          column.key,
          activityFor(participant.id, column),
        ]),
      );
      return {
        participantId: participant.id,
        externalId: participant.externalId,
        fullName: participant.fullName,
        sex: participant.sex,
        institutionId: participant.institutionId,
        institutionName: participant.institutionName,
        total: Object.values(cells).filter(
          (value) => value === "1" || value === "DSQ",
        ).length,
        cells,
      };
    })
    .sort((left, right) => collator.compare(left.externalId, right.externalId));
  const schools = institutionRows.map((institution) => {
    const schoolParticipants = participantRows
      .filter((participant) => participant.institutionId === institution.id)
      .map((participant) => participant.id);
    const cells = Object.fromEntries(
      columns.map((column) => {
        const count = schoolParticipants.reduce((sum, participantId) => {
          const value = activityFor(participantId, column);
          return sum + (value === "1" || value === "DSQ" ? 1 : 0);
        }, 0);
        return [column.key, count === 0 ? null : count];
      }),
    );
    return {
      institutionId: institution.id,
      institutionName: institution.name,
      total: Object.values(cells).reduce<number>(
        (sum, value) => sum + (value ?? 0),
        0,
      ),
      cells,
    };
  });
  return {
    columns,
    participantRows: individuals,
    schoolRows: addPlaces(schools),
    participantCountBySchool,
  };
}
