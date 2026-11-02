ALTER TABLE "results" ADD COLUMN "final_qualified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "results" ADD COLUMN "final_result" jsonb;--> statement-breakpoint
ALTER TABLE "sports" ADD COLUMN "has_final_round" boolean DEFAULT false NOT NULL;