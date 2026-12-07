import { describe, expect, it } from "vitest";
import { bookingOwnerLabel, bookingOwnerUpdate } from "./booking-owner";

describe("lodging booking owner", () => {
  it("assigns a school, organizer or sponsor exclusively", () => {
    expect(bookingOwnerUpdate("school-id")).toEqual({
      lodgingSchoolId: "school-id",
      organizerAssigned: false,
      sponsorAssigned: false,
    });
    expect(bookingOwnerUpdate("organizer")).toEqual({
      lodgingSchoolId: null,
      organizerAssigned: true,
      sponsorAssigned: false,
    });
    expect(bookingOwnerUpdate("sponsor")).toEqual({
      lodgingSchoolId: null,
      organizerAssigned: false,
      sponsorAssigned: true,
    });
    expect(bookingOwnerUpdate("")).toEqual({
      lodgingSchoolId: null,
      organizerAssigned: false,
      sponsorAssigned: false,
    });
  });

  it("shows the assigned owner in shared and exported room lists", () => {
    expect(bookingOwnerLabel(bookingOwnerUpdate("sponsor"), new Map())).toBe(
      "Sponsor",
    );
    expect(
      bookingOwnerLabel(
        bookingOwnerUpdate("school-id"),
        new Map([["school-id", "TÜ"]]),
      ),
    ).toBe("TÜ");
  });
});
