import { and, eq, inArray, lte } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import {
  entries,
  entryMembers,
  institutions,
  participants,
  results,
  sports,
} from "@/db/schema";
import type { MedalFinish } from "./medal-ranking";

export async function getPublishedMedalFinishes(
  eventId: string,
  publishedSportIds: Set<string>,
): Promise<MedalFinish[]> {
  if (publishedSportIds.size === 0) return [];
  const rows = await getDatabase()
    .select({
      participantId: participants.id,
      externalId: participants.externalId,
      fullName: participants.fullName,
      sex: participants.sex,
      institutionName: institutions.name,
      placeFrom: results.rankFrom,
    })
    .from(results)
    .innerJoin(entries, eq(entries.id, results.entryId))
    .innerJoin(sports, eq(sports.id, entries.sportId))
    .innerJoin(entryMembers, eq(entryMembers.entryId, entries.id))
    .innerJoin(participants, eq(participants.id, entryMembers.participantId))
    .leftJoin(institutions, eq(institutions.id, participants.institutionId))
    .where(
      and(
        eq(sports.eventId, eventId),
        inArray(sports.id, [...publishedSportIds]),
        eq(entries.status, "registered"),
        eq(results.status, "valid"),
        lte(results.rankFrom, 3),
        eq(participants.hasImportError, false),
      ),
    );
  return rows.flatMap((row): MedalFinish[] => {
    if (
      !row.externalId ||
      !row.fullName ||
      (row.sex !== "M" && row.sex !== "N") ||
      (row.placeFrom !== 1 && row.placeFrom !== 2 && row.placeFrom !== 3)
    )
      return [];
    return [
      {
        participantId: row.participantId,
        externalId: row.externalId,
        fullName: row.fullName,
        sex: row.sex,
        institutionName: row.institutionName ?? "Kõrgkool puudub",
        placeFrom: row.placeFrom,
      },
    ];
  });
}
