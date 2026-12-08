import { and, eq, ne } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import {
  events,
  institutions,
  publications,
  representativeAssignments,
  sports,
} from "@/db/schema";
import {
  combinedStageName,
  combinedStageResultText,
} from "@/domain/combined-stages";
import { formatPlace } from "@/domain/scoring";
import { resultText } from "@/components/public-result-table";
import { getSportResultData } from "@/results/service";

export type RepresentativeResultRow = {
  entryId: string;
  sportId: string;
  sportName: string;
  sportForm: "individual" | "team";
  category: string;
  teamName: string;
  participants: string;
  place: string;
  result: string;
  resultNumeric: number | null;
  publication: "Esialgne" | "Lõplik";
  pointSegments: Array<string | null>;
  combinedStages?: Array<{ name: string; result: string }>;
};

export async function getRepresentativeResults(
  eventId: string,
  userId: string,
) {
  const db = getDatabase();
  const [[assignment], [event], published] = await Promise.all([
    db
      .select({
        institutionId: representativeAssignments.institutionId,
        institutionName: institutions.name,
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
      .limit(1),
    db
      .select({ name: events.name })
      .from(events)
      .where(eq(events.id, eventId))
      .limit(1),
    db
      .select({ sportId: publications.sportId, state: publications.state })
      .from(publications)
      .innerJoin(sports, eq(sports.id, publications.sportId))
      .where(
        and(
          eq(publications.eventId, eventId),
          eq(publications.kind, "sport"),
          ne(publications.state, "hidden"),
        ),
      ),
  ]);
  if (!assignment || !event) return null;
  const rows: RepresentativeResultRow[] = [];
  for (const publication of published) {
    if (!publication.sportId) continue;
    const data = await getSportResultData(eventId, publication.sportId);
    if (!data) continue;
    for (const category of ["M", "N", "mixed"] as const) {
      for (const ranked of data.rankedByCategory[category]) {
        if (ranked.displayStatus === "missing") continue;
        const ownMembers = data.members.filter(
          (member) =>
            member.entryId === ranked.entryId &&
            member.institutionId === assignment.institutionId,
        );
        if (!ownMembers.length) continue;
        const source = data.rows.find(
          (item) => item.entry.id === ranked.entryId,
        );
        if (!source) continue;
        rows.push({
          entryId: ranked.entryId,
          sportId: data.sport.id,
          sportName: data.sport.name,
          sportForm: data.sport.form,
          category:
            category === "mixed"
              ? "Segaarvestus"
              : category === "M"
                ? "Mehed"
                : "Naised",
          teamName: source.entry.teamName ?? "",
          participants: ownMembers
            .map((member) => member.fullName ?? member.externalId ?? "")
            .join(", "),
          place: ranked.place ? formatPlace(ranked.place) : "",
          result: resultText(data, ranked.entryId, ranked.displayStatus),
          resultNumeric:
            ranked.displayStatus === "ranked" &&
            data.sport.resultType === "points" &&
            source.result.points != null
              ? Number(source.result.points)
              : null,
          publication: publication.state === "final" ? "Lõplik" : "Esialgne",
          pointSegments: source.result.pointSegments ?? [],
          combinedStages: data.sport.combinedStages?.map((stage, index) => ({
            name: combinedStageName(stage, index),
            result: combinedStageResultText(
              stage,
              ranked.combinedScore?.stages[index],
            ),
          })),
        });
      }
    }
  }
  return {
    eventName: event.name,
    institutionName: assignment.institutionName,
    rows,
  };
}
