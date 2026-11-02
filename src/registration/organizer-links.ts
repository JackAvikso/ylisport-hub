import { and, asc, eq, gt } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { events, registrationLimits, sports } from "@/db/schema";
import { normalizePublicSlug } from "@/domain/event";

export async function getEligibleOrganizerSports(eventId?: string) {
  return getDatabase()
    .selectDistinct({
      id: sports.id,
      eventId: events.id,
      eventSlug: events.publicSlug,
      name: sports.name,
      form: sports.form,
      displayOrder: sports.displayOrder,
    })
    .from(sports)
    .innerJoin(events, eq(events.id, sports.eventId))
    .innerJoin(registrationLimits, eq(registrationLimits.sportId, sports.id))
    .where(
      and(
        ...(eventId ? [eq(sports.eventId, eventId)] : []),
        eq(sports.openToRepresentatives, true),
        gt(registrationLimits.maximumEntries, 0),
      ),
    )
    .orderBy(asc(sports.displayOrder));
}

export function organizerSportSlug(name: string) {
  return name
    .normalize("NFC")
    .toLocaleLowerCase("et-EE")
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

export function matchesOrganizerSportSlug(
  name: string,
  slug: string,
  sportId?: string,
) {
  let decoded = slug;
  try {
    decoded = decodeURIComponent(slug);
  } catch {
    return false;
  }
  const sportSlug = organizerSportSlug(name);
  return (
    sportSlug === decoded ||
    normalizePublicSlug(name) === decoded ||
    (sportId !== undefined && `${sportSlug}-${sportId.slice(0, 8)}` === decoded)
  );
}

export function organizerLinkPath(
  sport: { id: string; name: string; eventSlug: string },
  sameNameCount: number,
  sameEventSlugCount: number,
) {
  const slug = organizerSportSlug(sport.name);
  return sameNameCount === 1
    ? `/registreeringud/${slug}`
    : `/registreeringud/${sport.eventSlug}/${sameEventSlugCount === 1 ? slug : `${slug}-${sport.id.slice(0, 8)}`}`;
}

export function organizerLinksForEvent(
  allSports: Array<{
    id: string;
    eventId: string;
    eventSlug: string;
    name: string;
    displayOrder: number;
  }>,
  eventId: string,
) {
  const counts = new Map<string, number>();
  const eventCounts = new Map<string, number>();
  for (const sport of allSports) {
    const slug = organizerSportSlug(sport.name);
    counts.set(slug, (counts.get(slug) ?? 0) + 1);
    const key = `${sport.eventId}:${slug}`;
    eventCounts.set(key, (eventCounts.get(key) ?? 0) + 1);
  }
  return allSports
    .filter((sport) => sport.eventId === eventId)
    .map((sport) => ({
      ...sport,
      path: organizerLinkPath(
        sport,
        counts.get(organizerSportSlug(sport.name)) ?? 1,
        eventCounts.get(`${sport.eventId}:${organizerSportSlug(sport.name)}`) ??
          1,
      ),
    }));
}
