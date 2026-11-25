ALTER TABLE "events" ADD COLUMN "individual_activity_top_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "individual_podium_top_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "activity_coefficient" integer DEFAULT 24 NOT NULL;--> statement-breakpoint
ALTER TABLE "sports" ADD COLUMN "tournament_url" text;