import { DashboardOverviewContent } from "./dashboard-overview-content";
import Image from "next/image";
import type { getSharedEventOverview } from "@/reports/shared-event-overview";
import { EventOverviewHeading } from "./event-overview-heading";
import { OrganizerAnnouncement } from "./organizer-announcement";
import { EventOverviewLastChange } from "./event-overview-last-change";

export function SharedEventOverview({
  event,
  overview,
  announcementAction,
}: {
  event: {
    name: string;
    publicSlug: string;
    logoPath: string | null;
    status: "draft" | "active" | "finished";
    organizerAnnouncement: string | null;
  };
  overview: Awaited<ReturnType<typeof getSharedEventOverview>>;
  announcementAction?: (formData: FormData) => Promise<void>;
}) {
  const { lastChangedAt } = overview;
  const slug = encodeURIComponent(event.publicSlug);
  return (
    <div className="event-overview-dashboard">
      <EventOverviewHeading
        event={event}
        aside={
          <div className="event-overview-header-cards">
            <OrganizerAnnouncement
              text={event.organizerAnnouncement}
              save={announcementAction}
            />
            {lastChangedAt !== null ? (
              <EventOverviewLastChange at={lastChangedAt} />
            ) : null}
          </div>
        }
      />
      <DashboardOverviewContent
        overview={overview}
        resultsCard={
          <section
            className="event-overview-chart event-results-qr"
            aria-labelledby="event-results-qr-title"
          >
            <h2 id="event-results-qr-title">Kõik tulemused</h2>
            <a href={`/v/${slug}`}>
              <Image
                src={`/api/public/${slug}/qr/png`}
                alt="Ava ürituse avalikud tulemused"
                width={160}
                height={160}
                unoptimized
              />
            </a>
          </section>
        }
      />
    </div>
  );
}
