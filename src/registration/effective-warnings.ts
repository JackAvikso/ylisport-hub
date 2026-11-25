import { sql } from "drizzle-orm";

// A limit is a property of the current school/category, not of the moment
// when an entry was saved. Keep all other warnings intact.
export function effectiveRegistrationWarnings() {
  return sql<string[]>`(CASE WHEN NOT EXISTS (
    SELECT 1 FROM registration_limits AS matching_limit
    WHERE matching_limit.sport_id = "entries"."sport_id"
      AND matching_limit.institution_id = "entries"."represented_institution_id"
      AND matching_limit.category = "entries"."category"
  ) THEN "entries"."registration_warning_codes" ELSE (
    ("entries"."registration_warning_codes" - 'REGISTRATION_LIMIT_EXCEEDED')
    || CASE WHEN "entries"."status" <> 'withdrawn'
      AND "entries"."represented_institution_id" IS NOT NULL
      AND (
        SELECT count(*) FROM entries AS current_entry
        WHERE current_entry.sport_id = "entries"."sport_id"
          AND current_entry.represented_institution_id = "entries"."represented_institution_id"
          AND current_entry.category = "entries"."category"
          AND current_entry.status <> 'withdrawn'
          AND (current_entry.created_at, current_entry.id) <= ("entries"."created_at", "entries"."id")
      ) > COALESCE((
        SELECT maximum_entries FROM registration_limits AS current_limit
        WHERE current_limit.sport_id = "entries"."sport_id"
          AND current_limit.institution_id = "entries"."represented_institution_id"
          AND current_limit.category = "entries"."category"
      ), 0)
      THEN '["REGISTRATION_LIMIT_EXCEEDED"]'::jsonb ELSE '[]'::jsonb END
  ) END)`;
}
