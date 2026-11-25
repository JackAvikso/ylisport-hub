import { sortAwardSports, type AwardsData } from "@/awards/service";

export type AwardsExportOptions = {
  includeActivity: boolean;
  includeValuable: boolean;
  includePerformance?: boolean;
  includeActivityRanking?: boolean;
};

export function selectAwardsForExport(request: Request, data: AwardsData) {
  const url = new URL(request.url);
  const rawItems = url.searchParams.get("items");
  const canPrintValuable = data.event.allowValuableParticipant !== false;
  if (rawItems === null)
    return {
      data,
      options: {
        includeActivity: true,
        includeValuable: canPrintValuable,
        includePerformance: true,
        includeActivityRanking: true,
      },
    };

  const items = rawItems.split(",").filter(Boolean);
  const validIds = new Set([
    "activity",
    ...(canPrintValuable ? ["valuable"] : []),
    "performance",
    "activity-ranking",
    ...data.sports.map((sport) => sport.id),
  ]);
  if (!items.length || items.some((item) => !validIds.has(item))) return null;

  const selected = new Set(items);
  const sort = url.searchParams.get("sort");
  if (sort && !["order", "updated", "name"].includes(sort)) return null;
  const sports =
    sort === "name"
      ? data.sports
          .filter((sport) => selected.has(sport.id))
          .sort((left, right) =>
            left.name.localeCompare(right.name, "et-EE", {
              sensitivity: "base",
            }),
          )
      : sortAwardSports(
          data.sports.filter((sport) => selected.has(sport.id)),
          sort === "updated" ? "updated" : "order",
        );
  return {
    data: {
      ...data,
      sports,
      publishedSportCount: sports.filter(
        (sport) => sport.publicationState !== "hidden",
      ).length,
    },
    options: {
      includeActivity: selected.has("activity"),
      includeValuable: selected.has("valuable"),
      includePerformance: selected.has("performance"),
      includeActivityRanking: selected.has("activity-ranking"),
    },
  };
}
