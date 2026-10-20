import { eq } from "drizzle-orm";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDatabase } from "@/db/client";
import { events, sportOrganizerLinks, sports } from "@/db/schema";
import {
  getEligibleOrganizerSports,
  matchesOrganizerSportSlug,
} from "@/registration/organizer-links";
import { SharedRegistrationView } from "../shared-registration-view";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SharedRegistrationsPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  await connection();
  const { token } = await params;
  const allSports = await getEligibleOrganizerSports();
  const matches = allSports.filter((sport) =>
    matchesOrganizerSportSlug(sport.name, token, sport.id),
  );
  if (matches.length === 1) {
    const sport = matches[0];
    const [event] = await getDatabase()
      .select({ name: events.name, themeColor: events.themeColor })
      .from(events)
      .where(eq(events.id, sport.eventId))
      .limit(1);
    if (!event) notFound();
    return (
      <div className="event-theme" data-theme={event.themeColor}>
        <SharedRegistrationView
          sport={{
            sportId: sport.id,
            sportName: sport.name,
            form: sport.form,
            eventName: event.name,
          }}
        />
      </div>
    );
  }
  if (matches.length > 1) notFound();

  // Previously shared random-token links keep working.
  const [link] = await getDatabase()
    .select({
      sportId: sports.id,
      sportName: sports.name,
      form: sports.form,
      eventId: events.id,
      eventName: events.name,
      themeColor: events.themeColor,
    })
    .from(sportOrganizerLinks)
    .innerJoin(sports, eq(sports.id, sportOrganizerLinks.sportId))
    .innerJoin(events, eq(events.id, sports.eventId))
    .where(eq(sportOrganizerLinks.token, token))
    .limit(1);
  if (!link || !allSports.some((sport) => sport.id === link.sportId))
    notFound();
  return (
    <div className="event-theme" data-theme={link.themeColor}>
      <SharedRegistrationView sport={link} />
    </div>
  );
}
