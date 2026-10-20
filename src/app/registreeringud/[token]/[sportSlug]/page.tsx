import { eq } from "drizzle-orm";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDatabase } from "@/db/client";
import { events } from "@/db/schema";
import {
  getEligibleOrganizerSports,
  matchesOrganizerSportSlug,
} from "@/registration/organizer-links";
import { SharedRegistrationView } from "../../shared-registration-view";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SharedEventSportRegistrationsPage({
  params,
}: {
  params: Promise<{ token: string; sportSlug: string }>;
}) {
  await connection();
  const { token: eventSlug, sportSlug } = await params;
  const matches = (await getEligibleOrganizerSports()).filter(
    (sport) =>
      sport.eventSlug === eventSlug &&
      matchesOrganizerSportSlug(sport.name, sportSlug, sport.id),
  );
  if (matches.length !== 1) notFound();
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
