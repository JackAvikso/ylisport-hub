import { cache } from "react";
import { eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { events, publications } from "@/db/schema";

export function publicReportVisibility(
  rows: Array<{ kind: string; state: string; sportId: string | null }>,
  tops = { activity: false, podium: false },
) {
  const published = (kind: string) =>
    rows.some(
      (row) =>
        row.kind === kind &&
        row.sportId === null &&
        (row.state === "preliminary" || row.state === "final"),
    );
  return {
    performance: published("performance") || tops.podium,
    activity: published("activity") || tops.activity,
    performanceTopOnly: !published("performance") && tops.podium,
    activityTopOnly: !published("activity") && tops.activity,
  };
}

export const getPublicReportVisibility = cache(async (slug: string) => {
  const db = getDatabase();
  const [event] = await db
    .select({
      id: events.id,
      individualActivityTopEnabled: events.individualActivityTopEnabled,
      individualPodiumTopEnabled: events.individualPodiumTopEnabled,
    })
    .from(events)
    .where(eq(events.publicSlug, slug))
    .limit(1);
  if (!event) return publicReportVisibility([]);
  const rows = await db
    .select({
      kind: publications.kind,
      state: publications.state,
      sportId: publications.sportId,
    })
    .from(publications)
    .where(eq(publications.eventId, event.id));
  return publicReportVisibility(rows, {
    activity: event.individualActivityTopEnabled,
    podium: event.individualPodiumTopEnabled,
  });
});
