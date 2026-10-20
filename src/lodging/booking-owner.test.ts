import { describe, expect, it } from "vitest";
import { bookingOwnerLabel, bookingOwnerUpdate } from "./booking-owner";

describe("lodging booking owner", () => {
  it("assigns a school, organizer or sponsor exclusively", () => {
    expect(bookingOwnerUpdate("school-id", false)).toEqual({
      lodgingSchoolId: "school-id",
      organizerAssigned: false,
      sponsorAssigned: false,
    });
    expect(bookingOwnerUpdate("organizer", false)).toEqual({
      lodgingSchoolId: null,
      organizerAssigned: true,
      sponsorAssigned: false,
    });
    expect(bookingOwnerUpdate("sponsor", false)).toEqual({
      lodgingSchoolId: null,
      organizerAssigned: false,
      sponsorAssigned: true,
    });
    expect(bookingOwnerUpdate("sponsor", true)).toEqual({
      lodgingSchoolId: null,
      organizerAssigned: false,
      sponsorAssigned: false,
    });
  });

  it("shows the assigned owner in shared and exported room lists", () => {
    expect(
      bookingOwnerLabel(bookingOwnerUpdate("sponsor", false), new Map()),
    ).toBe("Sponsor");
    expect(
      bookingOwnerLabel(
        bookingOwnerUpdate("school-id", false),
        new Map([["school-id", "TÜ"]]),
      ),
    ).toBe("TÜ");
  });
});
