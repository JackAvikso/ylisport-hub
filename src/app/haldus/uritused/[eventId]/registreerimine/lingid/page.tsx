import Link from "next/link";
import { requireEventAdmin } from "@/auth/session";
import {
  getEligibleOrganizerSports,
  organizerLinkPath,
  organizerSportSlug,
} from "@/registration/organizer-links";
import { CopyLinkButton } from "./copy-link-button";

export default async function OrganizerLinksPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  await requireEventAdmin(eventId);
  const allSports = await getEligibleOrganizerSports();
  const sportRows = allSports.filter((sport) => sport.eventId === eventId);
  const nameCounts = new Map<string, number>();
  const eventSlugCounts = new Map<string, number>();
  for (const sport of allSports) {
    const slug = organizerSportSlug(sport.name);
    nameCounts.set(slug, (nameCounts.get(slug) ?? 0) + 1);
    const eventKey = `${sport.eventId}:${slug}`;
    eventSlugCounts.set(eventKey, (eventSlugCounts.get(eventKey) ?? 0) + 1);
  }

  return (
    <div className="staff-workflow-page staff-registration-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">EELREGISTREERIMINE</span>
          <h1>Lingid ala korraldajale</h1>
          <p>
            Link näitab registreerimisi jooksvalt. Lingi saaja saab nimekirja
            vaadata ilma sisselogimata.
          </p>
        </div>
        <Link
          className="secondary-button"
          href={`/haldus/uritused/${eventId}/registreerimine`}
        >
          Tagasi eelregistreerimise juurde
        </Link>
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
                  const path = organizerLinkPath(
                    sport,
                    nameCounts.get(organizerSportSlug(sport.name)) ?? 1,
                    eventSlugCounts.get(
                      `${sport.eventId}:${organizerSportSlug(sport.name)}`,
                    ) ?? 1,
                  );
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
