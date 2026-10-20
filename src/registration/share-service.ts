import { and, asc, eq, inArray, ne } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { entries, entryMembers, institutions, participants } from "@/db/schema";
import type { TeamRegistrationExport } from "@/exports/registration-export";

export async function getTeamRegistrations(
  sportId: string,
  institutionId?: string,
): Promise<TeamRegistrationExport[]> {
  const db = getDatabase();
  const teams = await db
    .select({ id: entries.id, name: entries.teamName })
    .from(entries)
    .where(
      and(
        eq(entries.sportId, sportId),
        eq(entries.kind, "team"),
        ne(entries.status, "withdrawn"),
        ...(institutionId
          ? [eq(entries.representedInstitutionId, institutionId)]
          : []),
      ),
    )
    .orderBy(asc(entries.teamName));
  const ids = teams.map((team) => team.id);
  const members = ids.length
    ? await db
        .select({
          entryId: entryMembers.entryId,
          order: entryMembers.memberOrder,
          externalId: participants.externalId,
          name: participants.fullName,
          sex: participants.sex,
          institution: institutions.name,
        })
        .from(entryMembers)
        .innerJoin(
          participants,
          eq(participants.id, entryMembers.participantId),
        )
        .leftJoin(institutions, eq(institutions.id, participants.institutionId))
        .where(inArray(entryMembers.entryId, ids))
        .orderBy(asc(entryMembers.memberOrder))
    : [];
  const byTeam = new Map<string, TeamRegistrationExport["members"]>();
  for (const member of members) {
    const list = byTeam.get(member.entryId) ?? [];
    list.push({
      order: member.order,
      externalId: member.externalId ?? "",
      name: member.name ?? "",
      sex: member.sex ?? "",
      institution: member.institution ?? "",
    });
    byTeam.set(member.entryId, list);
  }
  return teams.map((team) => ({
    id: team.id,
    name: team.name ?? "",
    members: byTeam.get(team.id) ?? [],
  }));
}

export async function getIndividualRegistrations(sportId: string) {
  return getDatabase()
    .select({
      externalId: participants.externalId,
      name: participants.fullName,
      sex: participants.sex,
      institution: institutions.name,
    })
    .from(entries)
    .innerJoin(entryMembers, eq(entryMembers.entryId, entries.id))
    .innerJoin(participants, eq(participants.id, entryMembers.participantId))
    .leftJoin(institutions, eq(institutions.id, participants.institutionId))
    .where(
      and(
        eq(entries.sportId, sportId),
        eq(entries.kind, "individual"),
        ne(entries.status, "withdrawn"),
      ),
    )
    .orderBy(asc(participants.fullName));
}
