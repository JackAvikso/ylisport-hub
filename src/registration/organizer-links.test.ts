import { describe, expect, it } from "vitest";
import {
  matchesOrganizerSportSlug,
  organizerLinkPath,
  organizerLinksForEvent,
  organizerSportSlug,
} from "./organizer-links";

describe("ala korraldaja avalikud aadressid", () => {
  const sport = {
    id: "12345678-1234-1234-1234-123456789abc",
    name: "Võrkpall",
    eventSlug: "talimangud-test",
  };

  it("säilitab eestikeelsed tähed ja toetab vana lihtkirja", () => {
    expect(organizerSportSlug(sport.name)).toBe("võrkpall");
    expect(organizerLinkPath(sport, 1, 1)).toBe("/registreeringud/võrkpall");
    expect(matchesOrganizerSportSlug(sport.name, "v%C3%B5rkpall")).toBe(true);
    expect(matchesOrganizerSportSlug(sport.name, "vorkpall")).toBe(true);
  });

  it("eristab sama nimega alasid ürituse ja vajadusel ID järgi", () => {
    expect(organizerLinkPath(sport, 2, 1)).toBe(
      "/registreeringud/talimangud-test/võrkpall",
    );
    expect(organizerLinkPath(sport, 2, 2)).toBe(
      "/registreeringud/talimangud-test/võrkpall-12345678",
    );
    expect(
      matchesOrganizerSportSlug(sport.name, "võrkpall-12345678", sport.id),
    ).toBe(true);
  });
});

it("ekspordi ja lehe lingid arvestavad ka teiste ürituste nimekattuvusi", () => {
  const sports = [
    {
      id: "11111111-a",
      eventId: "a",
      eventSlug: "esimene",
      name: "Võrkpall",
      displayOrder: 1,
    },
    {
      id: "22222222-b",
      eventId: "a",
      eventSlug: "esimene",
      name: "Võrkpall",
      displayOrder: 2,
    },
    {
      id: "33333333-c",
      eventId: "b",
      eventSlug: "teine",
      name: "Võrkpall",
      displayOrder: 1,
    },
  ];
  const links = organizerLinksForEvent(sports, "a");
  expect(links.map((s) => s.path)).toEqual([
    "/registreeringud/esimene/võrkpall-11111111",
    "/registreeringud/esimene/võrkpall-22222222",
  ]);
  expect(links).toHaveLength(2);
});
