export function validGuestBirthDate(
  value: string,
  today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Europe/Tallinn",
  }),
) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value < "0001-01-01" ||
    value > today
  )
    return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

export function completeGuest(guest: {
  fullName: string;
  birthDate: string | null;
}) {
  return Boolean(guest.fullName.trim() && guest.birthDate);
}

export function displayBirthDate(value: string | null | undefined) {
  return value ? value.split("-").reverse().join(".") : "";
}
