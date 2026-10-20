import { and, desc, eq, lte } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDatabase } from "@/db/client";
import { events } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function LatestResultsPage() {
  const db = getDatabase();
  const [activeEvent] = await db
    .select({ publicSlug: events.publicSlug })
    .from(events)
    .where(and(eq(events.status, "active"), lte(events.startsAt, new Date())))
    .orderBy(desc(events.startsAt))
    .limit(1);
  const [latestEvent] = activeEvent
    ? [activeEvent]
    : await db
        .select({ publicSlug: events.publicSlug })
        .from(events)
        .where(lte(events.startsAt, new Date()))
        .orderBy(desc(events.startsAt))
        .limit(1);

  if (!latestEvent) redirect("/");
  redirect(`/v/${encodeURIComponent(latestEvent.publicSlug)}`);
}
