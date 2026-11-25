import { describe, expect, it } from "vitest";
import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import { entries, sports } from "@/db/schema";
import { effectiveRegistrationWarnings } from "./effective-warnings";

describe("limiidi hoiatuse päring", () => {
  it("säilitab välise tabeli viited nii ühe tabeli kui ka ühendatud päringus", () => {
    const db = drizzle.mock();
    const one = db
      .select({ warnings: effectiveRegistrationWarnings() })
      .from(entries)
      .toSQL().sql;
    const joined = db
      .select({ warnings: effectiveRegistrationWarnings() })
      .from(entries)
      .innerJoin(sports, eq(sports.id, entries.sportId))
      .toSQL().sql;
    for (const query of [one, joined]) {
      expect(query).toContain('current_limit.sport_id = "entries"."sport_id"');
      expect(query).toContain(
        'current_limit.institution_id = "entries"."represented_institution_id"',
      );
      expect(query).toContain('current_limit.category = "entries"."category"');
      expect(query).toContain(
        '(current_entry.created_at, current_entry.id) <= ("entries"."created_at", "entries"."id")',
      );
    }
  });
});
