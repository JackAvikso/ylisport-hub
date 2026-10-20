ALTER TYPE "public"."result_type" ADD VALUE 'non_stop';--> statement-breakpoint
ALTER TABLE "results" ADD COLUMN "shot_put_centimeters" integer;--> statement-breakpoint
ALTER TABLE "results" ADD COLUMN "long_jump_centimeters" integer;
