import { and, asc, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireEventRegistrationView } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { institutions, participants } from "@/db/schema";
import { representativeAssignments } from "@/db/schema";
import { canSearchParticipant } from "@/participants/search";
import { participantSearchCondition } from "@/participants/search-sql";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params;
  const access = await requireEventRegistrationView(eventId);
  const searchParams = new URL(request.url).searchParams;
  const query = searchParams.get("q")?.trim() ?? "";
  const requestedInstitutionId = searchParams.get("institutionId") ?? "";
  let institutionId = requestedInstitutionId;
  if (access.role === "representative" && requestedInstitutionId) {
    const [assignment] = await getDatabase()
      .select({ institutionId: representativeAssignments.institutionId })
      .from(representativeAssignments)
      .where(
        and(
          eq(representativeAssignments.eventId, eventId),
          eq(representativeAssignments.userId, access.user.id),
        ),
      )
      .limit(1);
    if (!assignment || assignment.institutionId !== requestedInstitutionId)
      return NextResponse.json({ participants: [] }, { status: 403 });
    institutionId = assignment.institutionId;
  }
  if (!canSearchParticipant(query))
    return NextResponse.json({ participants: [] });
  const rows = await getDatabase()
    .select({
      id: participants.id,
      externalId: participants.externalId,
      fullName: participants.fullName,
      sex: participants.sex,
      institutionId: participants.institutionId,
      institutionName: institutions.shortName,
    })
    .from(participants)
    .leftJoin(institutions, eq(institutions.id, participants.institutionId))
    .where(
      and(
        eq(participants.eventId, eventId),
        eq(participants.hasImportError, false),
        ...(institutionId
          ? [eq(participants.institutionId, institutionId)]
          : []),
        participantSearchCondition(query),
      ),
    )
    .orderBy(
      sql<number>`case when ${participants.externalId} = ${query} then 0 else 1 end`,
      asc(participants.fullName),
    )
    .limit(50);
  return NextResponse.json({ participants: rows });
}
