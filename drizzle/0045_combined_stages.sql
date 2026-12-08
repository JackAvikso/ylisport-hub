ALTER TYPE "public"."result_type" ADD VALUE 'combined_stages';--> statement-breakpoint
ALTER TABLE "results" ADD COLUMN "combined_values" jsonb;--> statement-breakpoint
ALTER TABLE "sports" ADD COLUMN "combined_stages" jsonb;