const ESTONIA_TIME_ZONE = "Europe/Tallinn";

function offsetAt(instant: Date): number {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ESTONIA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  return (
    Date.UTC(
      value("year"),
      value("month") - 1,
      value("day"),
      value("hour"),
      value("minute"),
      value("second"),
    ) - instant.getTime()
  );
}

export function parseEstonianDateTimeLocal(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return new Date(Number.NaN);
  const localAsUtc = Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4]),
    Number(match[5]),
  );
  const normalized = new Date(localAsUtc);
  if (
    normalized.getUTCFullYear() !== Number(match[1]) ||
    normalized.getUTCMonth() !== Number(match[2]) - 1 ||
    normalized.getUTCDate() !== Number(match[3]) ||
    normalized.getUTCHours() !== Number(match[4]) ||
    normalized.getUTCMinutes() !== Number(match[5])
  )
    return new Date(Number.NaN);
  let instant = new Date(localAsUtc - offsetAt(new Date(localAsUtc)));
  instant = new Date(localAsUtc - offsetAt(instant));
  return instant;
}

export function formatEstonianDateTimeLocal(value: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ESTONIA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(value);
  const text = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${text("year")}-${text("month")}-${text("day")}T${text("hour")}:${text("minute")}`;
}
