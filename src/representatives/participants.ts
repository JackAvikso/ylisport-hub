import { and, asc, eq, sql } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import {
  institutions,
  participants,
  representativeAssignments,
} from "@/db/schema";

export async function getRepresentativeParticipants(
  eventId: string,
  userId: string,
) {
  const db = getDatabase();
  const [assignment] = await db
    .select({
      institutionId: representativeAssignments.institutionId,
      institutionName: institutions.name,
      institutionShortName: institutions.shortName,
    })
    .from(representativeAssignments)
    .innerJoin(
      institutions,
      eq(institutions.id, representativeAssignments.institutionId),
    )
    .where(
      and(
        eq(representativeAssignments.eventId, eventId),
        eq(representativeAssignments.userId, userId),
      ),
    )
    .limit(1);
  if (!assignment) return null;
  const rows = await db
    .select({
      externalId: participants.externalId,
      fullName: participants.fullName,
      sex: participants.sex,
    })
    .from(participants)
    .where(
      and(
        eq(participants.eventId, eventId),
        eq(participants.institutionId, assignment.institutionId),
      ),
    )
    .orderBy(
      sql`case when ${participants.externalId} ~ '^[0-9]+$' then 0 else 1 end`,
      sql`case when ${participants.externalId} ~ '^[0-9]+$' then ${participants.externalId}::numeric end`,
      asc(participants.externalId),
    );
  return { ...assignment, rows };
}
