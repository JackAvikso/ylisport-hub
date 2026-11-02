CREATE TABLE "school_catalog" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" varchar(240) NOT NULL,
	"short_name" varchar(80) NOT NULL,
	"normalized_name" varchar(240) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "institutions" ADD COLUMN "school_id" uuid;--> statement-breakpoint
ALTER TABLE "institutions" ADD COLUMN "short_name" varchar(80);--> statement-breakpoint
ALTER TABLE "lodging_schools" ADD COLUMN "school_id" uuid;--> statement-breakpoint
CREATE UNIQUE INDEX "school_catalog_name_unique" ON "school_catalog" USING btree ("normalized_name");--> statement-breakpoint
ALTER TABLE "institutions" ADD CONSTRAINT "institutions_school_id_school_catalog_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school_catalog"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodging_schools" ADD CONSTRAINT "lodging_schools_school_id_school_catalog_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school_catalog"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "institutions_event_school_unique" ON "institutions" USING btree ("event_id","school_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lodging_schools_event_school_unique" ON "lodging_schools" USING btree ("event_id","school_id");--> statement-breakpoint
INSERT INTO "school_catalog" ("full_name", "short_name", "normalized_name")
SELECT DISTINCT ON ("normalized_name") "name", left("name", 80), "normalized_name"
FROM (
  SELECT "name", "normalized_name" FROM "institutions"
  UNION ALL
  SELECT "name", "normalized_name" FROM "lodging_schools"
) existing_schools
ORDER BY "normalized_name", "name";--> statement-breakpoint
UPDATE "institutions" i
SET "school_id" = c."id", "short_name" = c."short_name"
FROM "school_catalog" c
WHERE i."normalized_name" = c."normalized_name";--> statement-breakpoint
UPDATE "lodging_schools" l
SET "school_id" = c."id"
FROM "school_catalog" c
WHERE l."normalized_name" = c."normalized_name";--> statement-breakpoint
INSERT INTO "institutions" ("event_id", "school_id", "name", "short_name", "normalized_name")
SELECT l."event_id", l."school_id", c."full_name", c."short_name", c."normalized_name"
FROM "lodging_schools" l
JOIN "school_catalog" c ON c."id" = l."school_id"
WHERE NOT EXISTS (
  SELECT 1 FROM "institutions" i
  WHERE i."event_id" = l."event_id" AND i."school_id" = l."school_id"
);--> statement-breakpoint
INSERT INTO "lodging_schools" ("event_id", "school_id", "name", "normalized_name")
SELECT i."event_id", i."school_id", c."full_name", c."normalized_name"
FROM "institutions" i
JOIN "school_catalog" c ON c."id" = i."school_id"
WHERE NOT EXISTS (
  SELECT 1 FROM "lodging_schools" l
  WHERE l."event_id" = i."event_id" AND l."school_id" = i."school_id"
);
