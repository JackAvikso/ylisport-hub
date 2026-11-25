ALTER TABLE "events" ADD COLUMN "allow_valuable_participant" boolean DEFAULT true NOT NULL;--> statement-breakpoint
UPDATE "lodging_units" AS old_unit SET "name" = 'Hostel 1', "updated_at" = now()
WHERE old_unit."name" = 'Majutusmaja 1' AND NOT EXISTS (SELECT 1 FROM "lodging_units" WHERE "name" = 'Hostel 1');
--> statement-breakpoint
UPDATE "lodging_units" AS old_unit SET "name" = 'Hostel 2', "updated_at" = now()
WHERE old_unit."name" = 'Majutusmaja 2' AND NOT EXISTS (SELECT 1 FROM "lodging_units" WHERE "name" = 'Hostel 2');
