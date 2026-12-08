import { and, eq, ne } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDatabase } from "@/db/client";
import { events } from "@/db/schema";
import { SharedEventOverview } from "@/components/shared-event-overview";
import { getSharedEventOverview } from "@/reports/shared-event-overview";
import { DashboardAutoRefresh } from "./dashboard-auto-refresh";

export default async function PublicDashboardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = getDatabase();
  const [event] = await db
    .select({
      id: events.id,
      status: events.status,
      name: events.name,
      logoPath: events.logoPath,
      organizerAnnouncement: events.organizerAnnouncement,
      themeColor: events.themeColor,
      activityMinimumParticipants: events.activityMinimumParticipants,
      activityCoefficient: events.activityCoefficient,
      individualPodiumTopEnabled: events.individualPodiumTopEnabled,
      individualActivityTopEnabled: events.individualActivityTopEnabled,
    })
    .from(events)
    .where(and(eq(events.publicSlug, slug), ne(events.status, "draft")))
    .limit(1);
  if (!event) notFound();

  const overview = await getSharedEventOverview(event);

  return (
    <main
      className="event-theme public-event-dashboard"
      data-theme={event.themeColor}
    >
      <DashboardAutoRefresh />
      <div className="public-event-dashboard-content">
        <SharedEventOverview event={event} overview={overview} />
      </div>
    </main>
  );
}
