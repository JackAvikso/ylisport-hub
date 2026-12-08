import type { getSharedEventOverview } from "@/reports/shared-event-overview";
import { EventOverviewHeading } from "./event-overview-heading";
import { EventOverviewPanels } from "./event-overview-panels";
import { EventScheduleSidebar } from "./event-schedule-sidebar";
import { EventOverviewLeaders } from "./event-overview-leaders";
import { OrganizerAnnouncement } from "./organizer-announcement";

export function SharedEventOverview({
  event,
  overview,
  announcementAction,
}: {
  event: {
    name: string;
    logoPath: string | null;
    status: "draft" | "active" | "finished";
    organizerAnnouncement: string | null;
  };
  overview: Awaited<ReturnType<typeof getSharedEventOverview>>;
  announcementAction?: (formData: FormData) => Promise<void>;
}) {
  const { statistics, standings, podiums, leaders } = overview;
  return (
    <div className="event-overview-dashboard">
      <EventOverviewHeading
        event={event}
        aside={
          <OrganizerAnnouncement
            text={event.organizerAnnouncement}
            save={announcementAction}
          />
        }
      />
      <div className="event-overview-layout">
        <EventOverviewPanels
          statistics={{ ...statistics, detailedCards: true }}
          standings={standings}
        />
        <EventScheduleSidebar
          initialNow={statistics.scheduleAsOf}
          podiums={podiums}
          upcomingLimit={5}
          publicationLimit={3}
          sports={statistics.sports.map((sport) => ({
            id: sport.id,
            name: sport.name,
            startsAt: sport.startsAt.getTime(),
            endsAt: sport.endsAt?.getTime() ?? null,
            isFinal: sport.publicationState === "final",
            publicationState: sport.latestPublicationState,
            publishedAt: sport.latestPublishedAt?.getTime() ?? null,
          }))}
        />
        <EventOverviewLeaders leaders={leaders} />
      </div>
    </div>
  );
}
