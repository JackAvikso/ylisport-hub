export type BookingOwner = {
  lodgingSchoolId: string | null;
  organizerAssigned: boolean;
  sponsorAssigned: boolean;
};

export function bookingOwnerUpdate(selection: string): BookingOwner {
  return {
    lodgingSchoolId:
      selection === "organizer" || selection === "sponsor"
        ? null
        : selection || null,
    organizerAssigned: selection === "organizer",
    sponsorAssigned: selection === "sponsor",
  };
}

export function bookingOwnerLabel(
  booking: BookingOwner | null | undefined,
  schools: Map<string, string>,
): string {
  if (booking?.lodgingSchoolId)
    return schools.get(booking.lodgingSchoolId) ?? "";
  if (booking?.organizerAssigned) return "Korraldaja";
  if (booking?.sponsorAssigned) return "Sponsor";
  return "";
}
