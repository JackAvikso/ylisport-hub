import { and, desc, eq, lte, ne } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDatabase } from "@/db/client";
import { events } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function LatestResultsPage() {
  const db = getDatabase();
  const [activeEvent] = await db
    .select({ publicSlug: events.publicSlug })
    .from(events)
    .where(eq(events.status, "active"))
    .orderBy(desc(events.startsAt))
    .limit(1);
  const [latestEvent] = activeEvent
    ? [activeEvent]
    : await db
        .select({ publicSlug: events.publicSlug })
        .from(events)
        .where(
          and(ne(events.status, "draft"), lte(events.startsAt, new Date())),
        )
        .orderBy(desc(events.startsAt))
        .limit(1);

  if (!latestEvent) redirect("/");
  redirect(`/v/${encodeURIComponent(latestEvent.publicSlug)}`);
}
