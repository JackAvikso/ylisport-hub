import { EventPageEyebrow } from "@/app/haldus/uritused/[eventId]/event-breadcrumb";
import Link from "next/link";
import { requireEventAdminView } from "@/auth/session";
import {
  getEligibleOrganizerSports,
  organizerLinksForEvent,
} from "@/registration/organizer-links";
import { OrganizerLinksPrintDialog } from "./print-dialog";
import { CopyLinkButton } from "./copy-link-button";

export default async function OrganizerLinksPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  await requireEventAdminView(eventId);
  const allSports = await getEligibleOrganizerSports();
  const sportRows = organizerLinksForEvent(allSports, eventId);

  return (
    <div className="staff-workflow-page staff-registration-page">
      <header className="page-header">
        <div>
          <EventPageEyebrow
            current="Lingid ala korraldajale"
            parent={{ path: "registreerimine", label: "Eelregistreerimine" }}
          >
            EELREGISTREERIMINE
          </EventPageEyebrow>
          <h1>Lingid ala korraldajale</h1>
          <p>
            Link näitab registreerimisi jooksvalt. Lingi saaja saab nimekirja
            vaadata ilma sisselogimata.
          </p>
        </div>
        <div className="header-actions">
          <OrganizerLinksPrintDialog eventId={eventId} items={sportRows} />
          <Link
            className="secondary-button"
            href={`/haldus/uritused/${eventId}/registreerimine`}
          >
            Tagasi eelregistreerimise juurde
          </Link>
        </div>
      </header>
      <section className="data-panel">
        {sportRows.length ? (
          <div className="registration-overview-scroll">
            <table className="registration-overview-table organizer-links-table">
              <thead>
                <tr>
                  <th>Spordiala</th>
                  <th>Link</th>
                </tr>
              </thead>
              <tbody>
                {sportRows.map((sport) => {
                  const path = sport.path;
                  return (
                    <tr key={sport.id}>
                      <td>
                        <strong>{sport.name}</strong>
                      </td>
                      <td>
                        <div className="organizer-link-cell">
                          <Link
                            href={path}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {path}
                          </Link>
                          <CopyLinkButton path={path} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-state">
            Eelregistreerimiseks määratud spordialasid ei ole.
          </p>
        )}
      </section>
    </div>
  );
}
