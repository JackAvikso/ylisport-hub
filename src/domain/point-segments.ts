export function parsePointSegments(values: readonly string[]): {
  segments: Array<string | null>;
  total: string | null;
  complete: boolean;
} | null {
  const segments: Array<string | null> = [];
  let units = 0;
  for (const raw of values) {
    const value = raw.trim().replace(",", ".");
    if (!value) {
      segments.push(null);
      continue;
    }
    if (!/^-?\d+(?:\.\d{1,4})?$/.test(value)) return null;
    const number = Number(value);
    if (!Number.isFinite(number)) return null;
    units += Math.round(number * 10_000);
    segments.push(number.toString());
  }
  return {
    segments,
    total: segments.some((value) => value != null)
      ? (units / 10_000).toFixed(4)
      : null,
    complete: segments.every((value) => value != null),
  };
}
