import { asc, eq } from "drizzle-orm";
import { resultText } from "@/components/public-result-table";
import { getDatabase } from "@/db/client";
import { events, publications, sports } from "@/db/schema";
import { assignPlaceRanges, formatPlace } from "@/domain/scoring";
import { getActivityReport, type ParticipantActivityRow } from "@/reports/service";
import { getSportResultData } from "@/results/service";

export type AwardPublicationState = "hidden" | "preliminary" | "final";

export type AwardMember = {
  participantId: string;
  externalId: string;
  fullName: string;
  sex: "M" | "N";
  institutionName: string;
};

export type AwardPlacement = {
  entryId: string;
  category: "M" | "N" | "mixed";
  place: string;
  teamName: string | null;
  representedInstitutionName: string;
  result: string;
  members: AwardMember[];
};

export type AwardSport = {
  id: string;
  name: string;
  displayOrder: number;
  form: "individual" | "team";
  sexMode: "mixed" | "separate";
  publicationState: AwardPublicationState;
  placements: AwardPlacement[];
};

export type ActivityWinner = ParticipantActivityRow & { place: string };

export type AwardsData = {
  event: {
    id: string;
    name: string;
    location: string | null;
    startsAt: Date | null;
  };
  sports: AwardSport[];
  publishedSportCount: number;
  activityPublicationState: AwardPublicationState;
  activityWinners: { M: ActivityWinner[]; N: ActivityWinner[] };
};

export function rankActivityWinners(
  rows: ParticipantActivityRow[],
  sex: "M" | "N",
): ActivityWinner[] {
  const collator = new Intl.Collator("et-EE", {
    numeric: true,
    sensitivity: "base",
  });
  const eligible = rows
    .filter((row) => row.sex === sex && row.total > 0)
    .sort(
      (left, right) =>
        right.total - left.total ||
        collator.compare(left.externalId, right.externalId),
    );
  const places = assignPlaceRanges(
    eligible,
    (left, right) => left.total === right.total,
  );
  return eligible
    .map((row, index) => ({ ...row, place: formatPlace(places[index]) }))
    .filter((_row, index) => places[index].from <= 3);
}

export async function getAwardsData(eventId: string): Promise<AwardsData | null> {
  const db = getDatabase();
  const [[event], sportRows, publicationRows] = await Promise.all([
    db
      .select({
        id: events.id,
        name: events.name,
        location: events.location,
        startsAt: events.startsAt,
      })
      .from(events)
      .where(eq(events.id, eventId))
      .limit(1),
    db
      .select({
        id: sports.id,
        name: sports.name,
        displayOrder: sports.displayOrder,
        form: sports.form,
        sexMode: sports.sexMode,
      })
      .from(sports)
      .where(eq(sports.eventId, eventId))
      .orderBy(asc(sports.displayOrder)),
    db.select().from(publications).where(eq(publications.eventId, eventId)),
  ]);
  if (!event) return null;

  const publicationBySport = new Map(
    publicationRows
      .filter(
        (publication) => publication.kind === "sport" && publication.sportId,
      )
      .map((publication) => [publication.sportId!, publication.state]),
  );
  const publishedSportIds = new Set(
    [...publicationBySport.entries()]
      .filter(([, state]) => state !== "hidden")
      .map(([sportId]) => sportId),
  );

  const awardSports = await Promise.all(
    sportRows.map(async (sport): Promise<AwardSport> => {
      const publicationState = publicationBySport.get(sport.id) ?? "hidden";
      if (publicationState === "hidden")
        return { ...sport, publicationState, placements: [] };
      const data = await getSportResultData(eventId, sport.id);
      if (!data) return { ...sport, publicationState, placements: [] };
      const placements = (["M", "N", "mixed"] as const).flatMap((category) =>
        data.rankedByCategory[category]
          .filter(
            (ranked) =>
              ranked.displayStatus === "ranked" &&
              ranked.place != null &&
              ranked.place.from <= 3,
          )
          .map((ranked): AwardPlacement => {
            const source = data.rows.find(
              (row) => row.entry.id === ranked.entryId,
            )!;
            return {
              entryId: ranked.entryId,
              category,
              place: formatPlace(ranked.place!),
              teamName: source.entry.teamName,
              representedInstitutionName:
                source.representedInstitutionName ?? "Kõrgkool puudub",
              result: resultText(data, ranked.entryId, ranked.displayStatus),
              members: data.members
                .filter((member) => member.entryId === ranked.entryId)
                .map((member) => ({
                  participantId: member.participantId,
                  externalId: member.externalId ?? "",
                  fullName: member.fullName ?? "",
                  sex: member.sex!,
                  institutionName:
                    member.institutionName ?? "Kõrgkool puudub",
                })),
            };
          }),
      );
      return { ...sport, publicationState, placements };
    }),
  );

  const activityPublication = publicationRows.find(
    (publication) =>
      publication.kind === "activity" && publication.sportId == null,
  );
  const activityPublicationState = activityPublication?.state ?? "hidden";
  const activity =
    activityPublicationState === "hidden"
      ? null
      : await getActivityReport(eventId, publishedSportIds);

  return {
    event,
    sports: awardSports,
    publishedSportCount: publishedSportIds.size,
    activityPublicationState,
    activityWinners: {
      M: activity ? rankActivityWinners(activity.participantRows, "M") : [],
      N: activity ? rankActivityWinners(activity.participantRows, "N") : [],
    },
  };
}
