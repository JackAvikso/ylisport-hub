import { afterAll, describe, expect, it } from "vitest";
import { and, eq, ne } from "drizzle-orm";
import { getDatabase, closeDatabase } from "@/db/client";
import {
  entries,
  entryMembers,
  participants,
  publications,
  representativeAssignments,
} from "@/db/schema";
import { getRepresentativeResults } from "./results";
import { createRepresentativeResultsXlsx } from "@/exports/representative-results-export";

describe.skipIf(!process.env.RUN_DB_INTEGRATION)(
  "esindaja avaldatud tulemused",
  () => {
    afterAll(closeDatabase);
    it("näitab ja ekspordib ainult oma kõrgkooli avaldatud tulemused", async () => {
      const db = getDatabase();
      const assignments = await db.select().from(representativeAssignments);
      let visibleRows = 0;
      for (const assignment of assignments) {
        const data = await getRepresentativeResults(
          assignment.eventId,
          assignment.userId,
        );
        expect(data).not.toBeNull();
        const ownEntries = await db
          .select({ entryId: entries.id })
          .from(entries)
          .innerJoin(entryMembers, eq(entryMembers.entryId, entries.id))
          .innerJoin(
            participants,
            eq(participants.id, entryMembers.participantId),
          )
          .where(eq(participants.institutionId, assignment.institutionId));
        const allowed = new Set(ownEntries.map((row) => row.entryId));
        const published = await db
          .select({ sportId: publications.sportId })
          .from(publications)
          .where(
            and(
              eq(publications.eventId, assignment.eventId),
              eq(publications.kind, "sport"),
              ne(publications.state, "hidden"),
            ),
          );
        const publishedIds = new Set(published.map((row) => row.sportId));
        expect(
          data!.rows.every(
            (row) => allowed.has(row.entryId) && publishedIds.has(row.sportId),
          ),
        ).toBe(true);
        visibleRows += data!.rows.length;
        const file = await createRepresentativeResultsXlsx(data!);
        expect(file.byteLength).toBeGreaterThan(2000);
      }
      expect(visibleRows).toBeGreaterThan(0);
    });
  },
);
