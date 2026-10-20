ALTER TABLE "sports" ADD COLUMN "team_min_size" integer;
--> statement-breakpoint
ALTER TABLE "sports" ADD COLUMN "points_segments_count" integer;
--> statement-breakpoint
ALTER TABLE "results" ADD COLUMN "point_segments" jsonb;
--> statement-breakpoint
UPDATE "sports" SET "team_min_size" = 2 WHERE "form" = 'team';
