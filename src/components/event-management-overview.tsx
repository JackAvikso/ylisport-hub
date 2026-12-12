import Link from "next/link";
import { EventOverviewHeading } from "./event-overview-heading";
import { OrganizerAnnouncement } from "./organizer-announcement";

type DeadlineItem = {
  href: string;
  title: string;
  dateTime: string;
  label: string;
};

type ManagementAction = {
  href: string;
  title: string;
  detail: string;
};

export function EventManagementOverview({
  event,
  announcementAction,
  isAdmin,
  isAwarder,
  participantCount,
  sportCount,
  unfinishedResultCount,
  deadlines,
}: {
  event: {
    id: string;
    name: string;
    logoPath: string | null;
    status: "draft" | "active" | "finished";
    organizerAnnouncement: string | null;
    lodgingEnabled: boolean;
  };
  announcementAction?: (formData: FormData) => Promise<void>;
  isAdmin: boolean;
  isAwarder: boolean;
  participantCount: number;
  sportCount: number;
  unfinishedResultCount: number;
  deadlines: DeadlineItem[];
}) {
  const base = `/haldus/uritused/${event.id}`;
  const actions: ManagementAction[] = [];
  if (!isAwarder) {
    actions.push(
      {
        href: `${base}/osalejad`,
        title: "Osalejad",
        detail: `${participantCount} osalejat nimekirjas`,
      },
      {
        href: `${base}/registreerimine`,
        title: "Registreerimine",
        detail: `${sportCount} ala`,
      },
      {
        href: `${base}/tulemused`,
        title: "Tulemuste sisestamine",
        detail: `${unfinishedResultCount} ala vajab veel lõplikku kinnitamist`,
      },
    );
    if (event.lodgingEnabled) {
      actions.push({
        href: `${base}/majutus`,
        title: "Majutus",
        detail: "Vaata broneeringuid ja tähtaega",
      });
    }
  }
  actions.push({
    href: `${base}/autasustamine`,
    title: "Autasustamine",
    detail: "Vaata medalite arvestust",
  });
  if (isAdmin) {
    actions.push(
      {
        href: `${base}/arveldamine`,
        title: "Arveldamine",
        detail: "Vaata kõrgkoolide arveldusseisu",
      },
      {
        href: `${base}/seaded`,
        title: "Ürituse seaded",
        detail: "Muuda ürituse põhiandmeid ja tähtaegu",
      },
    );
  }

  return (
    <div className="event-management-overview">
      <EventOverviewHeading event={event} />
      <OrganizerAnnouncement
        text={event.organizerAnnouncement}
        save={announcementAction}
      />

      {!isAwarder ? (
        <section
          className="event-management-section"
          aria-labelledby="event-management-deadlines-title"
        >
          <div className="event-management-section-heading">
            <div>
              <span className="eyebrow">KORRALDUS</span>
              <h2 id="event-management-deadlines-title">Lähenevad tähtajad</h2>
            </div>
            {isAdmin ? (
              <Link href={`${base}/seaded`}>Kõik tähtajad ja seaded</Link>
            ) : null}
          </div>
          {deadlines.length ? (
            <ul className="event-management-deadlines">
              {deadlines.map((deadline) => (
                <li key={`${deadline.href}-${deadline.dateTime}`}>
                  <Link href={deadline.href}>
                    <strong>{deadline.title}</strong>
                    <time dateTime={deadline.dateTime}>{deadline.label}</time>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="event-management-empty">
              Lähiajal sulguvaid registreerimisi ega määratud tähtaegu pole.
            </p>
          )}
        </section>
      ) : null}

      <section
        className="event-management-section"
        aria-labelledby="event-management-actions-title"
      >
        <div className="event-management-section-heading">
          <div>
            <span className="eyebrow">KIIRLINGID</span>
            <h2 id="event-management-actions-title">Ürituse haldus</h2>
          </div>
        </div>
        <nav className="event-management-actions" aria-label="Ürituse haldus">
          {actions.map((action) => (
            <Link
              className="event-management-action"
              href={action.href}
              key={action.href}
            >
              <strong>{action.title}</strong>
              <span>{action.detail}</span>
            </Link>
          ))}
        </nav>
      </section>
    </div>
  );
}
