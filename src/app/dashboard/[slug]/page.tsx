import { and, eq, ne } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDatabase } from "@/db/client";
import { events } from "@/db/schema";
import { SharedEventOverview } from "@/components/shared-event-overview";
import { getSharedEventOverview } from "@/reports/shared-event-overview";
import { getPublicationRevision } from "@/reports/publication-revision";
import { DashboardAutoRefresh } from "./dashboard-auto-refresh";
import { StandingPreviewControls } from "./standing-preview-controls";

export default async function PublicDashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ proov?: string }>;
}) {
  const { slug } = await params;
  const preview =
    process.env.NODE_ENV === "development" &&
    (await searchParams).proov === "1";
  const db = getDatabase();
  const [event] = await db
    .select({
      id: events.id,
      publicSlug: events.publicSlug,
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

  const [overview, publicationRevision] = await Promise.all([
    getSharedEventOverview(event),
    getPublicationRevision(event.id),
  ]);

  return (
    <main
      className="event-theme public-event-dashboard"
      data-theme={event.themeColor}
    >
      {preview ? (
        <StandingPreviewControls />
      ) : (
        <DashboardAutoRefresh
          slug={slug}
          publicationRevision={publicationRevision}
        />
      )}
      <div className="public-event-dashboard-content">
        <SharedEventOverview event={event} overview={overview} />
      </div>
    </main>
  );
}
