export function canSearchParticipant(rawQuery: string): boolean {
  const query = rawQuery.trim();
  return query.length >= 2 || /^\d$/.test(query);
}

export function matchesParticipantSearch(
  rawQuery: string,
  externalId: string | null | undefined,
  fullName: string | null | undefined,
): boolean {
  const query = rawQuery.trim().toLocaleLowerCase("et-EE");
  if (!query) return true;
  const id = externalId?.toLocaleLowerCase("et-EE") ?? "";
  if (/^\d$/.test(query)) return id === query;
  if (/^\d+$/.test(query)) return id.startsWith(query);
  return (
    id.startsWith(query) ||
    (fullName?.toLocaleLowerCase("et-EE").includes(query) ?? false)
  );
}
