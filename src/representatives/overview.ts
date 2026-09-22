import { and, asc, eq, inArray, ne } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import {
  entries,
  entryMembers,
  institutions,
  institutionMvpSelections,
  participants,
  registrationLimits,
  representativeAssignments,
  results,
  sports,
  users,
} from "@/db/schema";

export async function getRepresentativeOverview(
  eventId: string,
  requestedInstitutionId?: string,
) {
  const db = getDatabase();
  const institutionRows = await db
    .select({ id: institutions.id, name: institutions.name })
    .from(institutions)
    .where(eq(institutions.eventId, eventId))
    .orderBy(asc(institutions.name));
  const selectedInstitution =
    institutionRows.find((row) => row.id === requestedInstitutionId) ??
    institutionRows[0];
  if (!selectedInstitution)
    return {
      institutions: institutionRows,
      selectedInstitution: null,
      representatives: [],
      sports: [],
      mvp: null,
    };

  const [representatives, sportRows, limitRows, entryRows, [mvp]] =
    await Promise.all([
      db
        .select({ id: users.id, username: users.username })
        .from(representativeAssignments)
        .innerJoin(users, eq(users.id, representativeAssignments.userId))
        .where(
          and(
            eq(representativeAssignments.eventId, eventId),
            eq(representativeAssignments.institutionId, selectedInstitution.id),
          ),
        )
        .orderBy(asc(users.username)),
      db
        .select()
        .from(sports)
        .where(
          and(
            eq(sports.eventId, eventId),
            eq(sports.openToRepresentatives, true),
          ),
        )
        .orderBy(asc(sports.displayOrder)),
      db
        .select()
        .from(registrationLimits)
        .where(eq(registrationLimits.institutionId, selectedInstitution.id)),
      db
        .select({
          entry: entries,
          resultStatus: results.status,
          registeredBy: users.username,
        })
        .from(entries)
        .leftJoin(results, eq(results.entryId, entries.id))
        .leftJoin(users, eq(users.id, entries.registeredByUserId))
        .where(
          and(
            eq(entries.representedInstitutionId, selectedInstitution.id),
            ne(entries.status, "withdrawn"),
          ),
        )
        .orderBy(asc(entries.createdAt)),
      db
        .select({
          participantId: participants.id,
          externalId: participants.externalId,
          fullName: participants.fullName,
          sex: participants.sex,
          institutionName: institutions.name,
        })
        .from(institutionMvpSelections)
        .innerJoin(
          participants,
          eq(participants.id, institutionMvpSelections.participantId),
        )
        .leftJoin(institutions, eq(institutions.id, participants.institutionId))
        .where(
          and(
            eq(institutionMvpSelections.eventId, eventId),
            eq(institutionMvpSelections.institutionId, selectedInstitution.id),
          ),
        )
        .limit(1),
    ]);

  const entryIds = entryRows.map((row) => row.entry.id);
  const memberRows = entryIds.length
    ? await db
        .select({
          entryId: entryMembers.entryId,
          participantId: participants.id,
          externalId: participants.externalId,
          fullName: participants.fullName,
          sex: participants.sex,
          institutionName: institutions.name,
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

  const sportsWithLimits = sportRows.filter((sport) =>
    limitRows.some(
      (limit) => limit.sportId === sport.id && limit.maximumEntries > 0,
    ),
  );
  return {
    institutions: institutionRows,
    selectedInstitution,
    representatives,
    mvp,
    sports: sportsWithLimits.map((sport) => {
      const categories =
        sport.sexMode === "mixed"
          ? (["mixed"] as const)
          : (["M", "N"] as const);
      const sportEntries = entryRows
        .filter((row) => row.entry.sportId === sport.id)
        .map((row) => ({
          ...row,
          members: memberRows.filter(
            (member) => member.entryId === row.entry.id,
          ),
        }));
      return {
        sport,
        capacities: categories.map((category) => ({
          category,
          maximum: limitRows
            .filter(
              (limit) =>
                limit.sportId === sport.id && limit.category === category,
            )
            .reduce((sum, limit) => sum + limit.maximumEntries, 0),
          used: sportEntries.filter((row) => row.entry.category === category)
            .length,
        })),
        entries: sportEntries,
      };
    }),
  };
}
