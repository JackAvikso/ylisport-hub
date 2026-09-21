export const PERFORMANCE_POINT_SCALE = [
  12, 10, 8, 7, 6, 5, 4, 3, 2, 1,
] as const;

export type PlaceRange = {
  from: number;
  to: number;
};

export type RankedEntry = {
  entryId: string;
  institutionId: string;
  place: PlaceRange;
};

export type PerformanceAward = {
  institutionId: string;
  entryId: string;
  schoolPlace: PlaceRange;
  points: number;
};

function pointsForPosition(position: number): number {
  return PERFORMANCE_POINT_SCALE[position - 1] ?? 1;
}

function average(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function formatPlace(place: PlaceRange): string {
  return place.from === place.to
    ? `${place.from}.`
    : `${place.from}.–${place.to}.`;
}

/**
 * Loob juba paremusjärjekorda seatud võtmetest võistluskohtade vahemikud.
 * Võrdsed järjestusvõtmed jagavad kõiki nende poolt hõivatud kohti.
 */
export function assignPlaceRanges<T>(
  items: readonly T[],
  isTied: (left: T, right: T) => boolean,
): PlaceRange[] {
  const ranges: PlaceRange[] = [];

  for (let start = 0; start < items.length;) {
    let end = start;
    while (end + 1 < items.length && isTied(items[start], items[end + 1])) {
      end += 1;
    }

    const range = { from: start + 1, to: end + 1 };
    for (let index = start; index <= end; index += 1) {
      ranges[index] = range;
    }
    start = end + 1;
  }

  return ranges;
}

/**
 * Kontrollib käsitsi sisestatud kohtade standardset võistlusjärjestust.
 * Näiteks 1, 1, 3 on lubatud; 1, 1, 2 või 1, 3 ei ole.
 */
export function validateManualPlaces(
  places: readonly number[],
): { valid: true } | { valid: false; message: string } {
  if (places.length === 0) return { valid: true };
  if (places.some((place) => !Number.isInteger(place) || place < 1)) {
    return { valid: false, message: "Koht peab olema positiivne täisarv." };
  }

  const sorted = [...places].sort((left, right) => left - right);
  let index = 0;
  let expected = 1;

  while (index < sorted.length) {
    const current = sorted[index];
    if (current !== expected) {
      return {
        valid: false,
        message: `Ebaloogiline kohajärjestus: oodatud koht ${expected}, sisestatud ${current}.`,
      };
    }

    let groupSize = 1;
    while (
      index + groupSize < sorted.length &&
      sorted[index + groupSize] === current
    ) {
      groupSize += 1;
    }
    expected += groupSize;
    index += groupSize;
  }

  return { valid: true };
}

/**
 * Arvutab kõrgkoolide paremuspunktid juba tulemuse järgi järjestatud kirjetele.
 * Kõrgkool saab ainult oma parima tulemuse eest punkte ega hoia järgmiste koolide
 * kohti kinni. Sama tulemusega erinevad koolid jagavad nende koolikohtade punkte.
 */
export function calculatePerformanceAwards(
  entries: readonly RankedEntry[],
): PerformanceAward[] {
  const seenInstitutions = new Set<string>();
  const awards: PerformanceAward[] = [];
  let schoolPosition = 1;

  for (let index = 0; index < entries.length;) {
    const groupPlace = entries[index].place;
    const group: RankedEntry[] = [];

    while (
      index < entries.length &&
      entries[index].place.from === groupPlace.from &&
      entries[index].place.to === groupPlace.to
    ) {
      group.push(entries[index]);
      index += 1;
    }

    const firstNewEntryByInstitution = new Map<string, RankedEntry>();
    for (const entry of group) {
      if (
        !seenInstitutions.has(entry.institutionId) &&
        !firstNewEntryByInstitution.has(entry.institutionId)
      ) {
        firstNewEntryByInstitution.set(entry.institutionId, entry);
      }
    }

    const newSchools = [...firstNewEntryByInstitution.values()];
    if (newSchools.length === 0) continue;

    const schoolPlace = {
      from: schoolPosition,
      to: schoolPosition + newSchools.length - 1,
    };
    const sharedPoints = average(
      Array.from({ length: newSchools.length }, (_, offset) =>
        pointsForPosition(schoolPosition + offset),
      ),
    );

    for (const entry of newSchools) {
      awards.push({
        institutionId: entry.institutionId,
        entryId: entry.entryId,
        schoolPlace,
        points: Number(sharedPoints.toFixed(2)),
      });
      seenInstitutions.add(entry.institutionId);
    }
    schoolPosition += newSchools.length;
  }

  return awards;
}
