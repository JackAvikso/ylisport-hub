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
