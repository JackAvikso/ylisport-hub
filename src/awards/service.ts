import { asc, eq } from "drizzle-orm";
import { resultText } from "@/components/public-result-table";
import { getDatabase } from "@/db/client";
import {
  events,
  institutionMvpSelections,
  institutions,
  participants,
  publications,
  sports,
} from "@/db/schema";
import { assignPlaceRanges, formatPlace } from "@/domain/scoring";
import {
  getActivityReport,
  type ParticipantActivityRow,
} from "@/reports/service";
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
  publishedAt: Date | null;
  placements: AwardPlacement[];
};

export type ValuableParticipant = {
  institutionId: string;
  institutionName: string;
  externalId: string;
  fullName: string;
  sex: "M" | "N";
};

export type ActivityWinner = ParticipantActivityRow & { place: string };

export type AwardsData = {
  event: {
    id: string;
    name: string;
    location: string | null;
    startsAt: Date | null;
    representativeAwardsLockedAt: Date | null;
    individualActivityTopEnabled?: boolean;
    activityCoefficient?: number;
    allowValuableParticipant?: boolean;
  };
  sports: AwardSport[];
  publishedSportCount: number;
  activityPublicationState: AwardPublicationState;
  activityWinners: { M: ActivityWinner[]; N: ActivityWinner[] };
  valuableParticipants: ValuableParticipant[];
  valuableParticipantInstitutionCount: number;
  valuableParticipantMissingInstitutions: string[];
};

export function sortAwardSports(
  sports: AwardSport[],
  mode: "order" | "updated",
) {
  return [...sports].sort((left, right) => {
    if (mode === "updated") {
      const timeDifference =
        (right.publishedAt?.getTime() ?? -1) -
        (left.publishedAt?.getTime() ?? -1);
      if (timeDifference) return timeDifference;
    }
    return left.displayOrder - right.displayOrder;
  });
}

export function missingValuableParticipantInstitutions(
  institutions: Array<{ id: string; name: string }>,
  selectedInstitutionIds: Iterable<string>,
) {
  const selected = new Set(selectedInstitutionIds);
  return institutions
    .filter((institution) => !selected.has(institution.id))
    .map((institution) => institution.name);
}

export function rankActivityWinners(
  rows: ParticipantActivityRow[],
  sex: "M" | "N",
  maxPlace = 3,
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
    .filter((_row, index) => places[index].from <= maxPlace);
}

export async function getAwardsData(
  eventId: string,
): Promise<AwardsData | null> {
  const db = getDatabase();
  const [[event], sportRows, publicationRows, institutionRows] =
    await Promise.all([
      db
        .select({
          id: events.id,
          name: events.name,
          location: events.location,
          startsAt: events.startsAt,
          representativeAwardsLockedAt: events.representativeAwardsLockedAt,
          individualActivityTopEnabled: events.individualActivityTopEnabled,
          activityCoefficient: events.activityCoefficient,
          allowValuableParticipant: events.allowValuableParticipant,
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
      db
        .selectDistinct({ id: institutions.id, name: institutions.name })
        .from(participants)
        .innerJoin(
          institutions,
          eq(participants.institutionId, institutions.id),
        )
        .where(eq(participants.eventId, eventId))
        .orderBy(asc(institutions.name)),
    ]);
  if (!event) return null;

  const publicationBySport = new Map(
    publicationRows
      .filter(
        (publication) => publication.kind === "sport" && publication.sportId,
      )
      .map((publication) => [publication.sportId!, publication]),
  );
  const publishedSportIds = new Set(
    [...publicationBySport.entries()]
      .filter(([, publication]) => publication.state !== "hidden")
      .map(([sportId]) => sportId),
  );

  const awardSports = await Promise.all(
    sportRows.map(async (sport): Promise<AwardSport> => {
      const publication = publicationBySport.get(sport.id);
      const publicationState = publication?.state ?? "hidden";
      const publishedAt = publication?.publishedAt ?? null;
      if (publicationState === "hidden")
        return { ...sport, publicationState, publishedAt, placements: [] };
      const data = await getSportResultData(eventId, sport.id);
      if (!data)
        return { ...sport, publicationState, publishedAt, placements: [] };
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
                  institutionName: member.institutionName ?? "Kõrgkool puudub",
                })),
            };
          }),
      );
      return { ...sport, publicationState, publishedAt, placements };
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

  const valuableParticipantRows = await db
    .select({
      institutionId: institutions.id,
      institutionName: institutions.name,
      externalId: participants.externalId,
      fullName: participants.fullName,
      sex: participants.sex,
    })
    .from(institutionMvpSelections)
    .innerJoin(
      institutions,
      eq(institutionMvpSelections.institutionId, institutions.id),
    )
    .innerJoin(
      participants,
      eq(institutionMvpSelections.participantId, participants.id),
    )
    .where(eq(institutionMvpSelections.eventId, eventId))
    .orderBy(asc(institutions.name));
  const valuableParticipants: ValuableParticipant[] = valuableParticipantRows
    .filter(
      (row) =>
        event.allowValuableParticipant !== false &&
        row.externalId &&
        row.fullName &&
        (row.sex === "M" || row.sex === "N"),
    )
    .map((row) => ({
      institutionId: row.institutionId,
      institutionName: row.institutionName,
      externalId: row.externalId!,
      fullName: row.fullName!,
      sex: row.sex!,
    }));
  return {
    event,
    sports: awardSports,
    publishedSportCount: publishedSportIds.size,
    activityPublicationState,
    activityWinners: {
      M:
        activity && event.individualActivityTopEnabled
          ? rankActivityWinners(activity.participantRows, "M")
          : [],
      N:
        activity && event.individualActivityTopEnabled
          ? rankActivityWinners(activity.participantRows, "N")
          : [],
    },
    valuableParticipants,
    valuableParticipantInstitutionCount:
      event.allowValuableParticipant === false ? 0 : institutionRows.length,
    valuableParticipantMissingInstitutions:
      event.allowValuableParticipant === false
        ? []
        : missingValuableParticipantInstitutions(
            institutionRows,
            valuableParticipantRows.map((row) => row.institutionId),
          ),
  };
}
