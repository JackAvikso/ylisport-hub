ALTER TYPE "public"."entry_status" ADD VALUE 'incomplete' BEFORE 'withdrawn';--> statement-breakpoint
ALTER TABLE "export_jobs" ADD COLUMN "sport_id" uuid;--> statement-breakpoint
ALTER TABLE "export_jobs" ADD COLUMN "invalidated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "export_jobs" ADD CONSTRAINT "export_jobs_sport_id_sports_id_fk" FOREIGN KEY ("sport_id") REFERENCES "public"."sports"("id") ON DELETE cascade ON UPDATE no action;