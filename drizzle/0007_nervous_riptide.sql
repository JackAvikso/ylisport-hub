WITH "ranked_sport_publications" AS (
	SELECT "id", row_number() OVER (PARTITION BY "sport_id", "kind" ORDER BY "updated_at" DESC, "id" DESC) AS "row_number"
	FROM "publications"
	WHERE "sport_id" IS NOT NULL
)
DELETE FROM "publications"
WHERE "id" IN (SELECT "id" FROM "ranked_sport_publications" WHERE "row_number" > 1);--> statement-breakpoint
WITH "ranked_report_publications" AS (
	SELECT "id", row_number() OVER (PARTITION BY "event_id", "kind" ORDER BY "updated_at" DESC, "id" DESC) AS "row_number"
	FROM "publications"
	WHERE "sport_id" IS NULL
)
DELETE FROM "publications"
WHERE "id" IN (SELECT "id" FROM "ranked_report_publications" WHERE "row_number" > 1);--> statement-breakpoint
CREATE UNIQUE INDEX "publications_sport_unique" ON "publications" USING btree ("sport_id","kind") WHERE "publications"."sport_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "publications_report_unique" ON "publications" USING btree ("event_id","kind") WHERE "publications"."sport_id" is null;
