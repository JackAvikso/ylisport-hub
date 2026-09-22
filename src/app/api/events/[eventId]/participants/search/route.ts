import { and, asc, eq, ilike, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireEventAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { institutions, participants } from "@/db/schema";
import { representativeAssignments } from "@/db/schema";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params;
  const access = await requireEventAccess(eventId);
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
  if (query.length < 2) return NextResponse.json({ participants: [] });
  const pattern = `%${query.replaceAll("%", "\\%").replaceAll("_", "\\_")}%`;
  const rows = await getDatabase()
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
        ...(institutionId
          ? [eq(participants.institutionId, institutionId)]
          : []),
        or(
          ilike(participants.fullName, pattern),
          ilike(participants.externalId, pattern),
        ),
      ),
    )
    .orderBy(asc(participants.fullName))
    .limit(12);
  return NextResponse.json({ participants: rows });
}
