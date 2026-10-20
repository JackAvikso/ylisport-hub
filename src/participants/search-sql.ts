import { eq, ilike, or } from "drizzle-orm";
import { participants } from "@/db/schema";

function escapeLike(value: string): string {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll("%", "\\%")
    .replaceAll("_", "\\_");
}

export function participantSearchCondition(rawQuery: string) {
  const query = rawQuery.trim();
  if (/^\d$/.test(query)) return eq(participants.externalId, query);
  const idPrefix = ilike(participants.externalId, `${escapeLike(query)}%`);
  if (/^\d+$/.test(query)) return idPrefix;
  return or(ilike(participants.fullName, `%${escapeLike(query)}%`), idPrefix)!;
}
