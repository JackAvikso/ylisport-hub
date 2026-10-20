export type BookingOwner = {
  lodgingSchoolId: string | null;
  organizerAssigned: boolean;
  sponsorAssigned: boolean;
};

export function bookingOwnerUpdate(
  selection: string,
  reserved: boolean,
): BookingOwner {
  return {
    lodgingSchoolId:
      reserved || selection === "organizer" || selection === "sponsor"
        ? null
        : selection || null,
    organizerAssigned: !reserved && selection === "organizer",
    sponsorAssigned: !reserved && selection === "sponsor",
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
