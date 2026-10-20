import { assignPlaceRanges, formatPlace } from "@/domain/scoring";

export type MedalFinish = {
  participantId: string;
  externalId: string;
  fullName: string;
  sex: "M" | "N";
  institutionName: string;
  placeFrom: 1 | 2 | 3;
};

export type MedalLeader = {
  participantId: string;
  externalId: string;
  fullName: string;
  institutionName: string;
  gold: number;
  silver: number;
  bronze: number;
  points: number;
  place: string;
};

export function rankMedalLeaders(
  finishes: readonly MedalFinish[],
  sex: "M" | "N",
  maxPlace = 10,
): MedalLeader[] {
  const byParticipant = new Map<
    string,
    Omit<MedalLeader, "points" | "place">
  >();
  for (const finish of finishes) {
    if (finish.sex !== sex) continue;
    const leader = byParticipant.get(finish.participantId) ?? {
      participantId: finish.participantId,
      externalId: finish.externalId,
      fullName: finish.fullName,
      institutionName: finish.institutionName,
      gold: 0,
      silver: 0,
      bronze: 0,
    };
    if (finish.placeFrom === 1) leader.gold += 1;
    if (finish.placeFrom === 2) leader.silver += 1;
    if (finish.placeFrom === 3) leader.bronze += 1;
    byParticipant.set(finish.participantId, leader);
  }
  const collator = new Intl.Collator("et-EE", {
    numeric: true,
    sensitivity: "base",
  });
  const ranked = [...byParticipant.values()]
    .map((leader) => ({
      ...leader,
      points: leader.gold * 3 + leader.silver * 2 + leader.bronze,
    }))
    .sort(
      (left, right) =>
        right.points - left.points ||
        right.gold - left.gold ||
        right.silver - left.silver ||
        right.bronze - left.bronze ||
        collator.compare(left.externalId, right.externalId),
    );
  const places = assignPlaceRanges(
    ranked,
    (left, right) => left.points === right.points,
  );
  return ranked
    .map((leader, index) => ({
      ...leader,
      place: formatPlace(places[index]),
    }))
    .filter((_leader, index) => places[index].from <= maxPlace);
}
