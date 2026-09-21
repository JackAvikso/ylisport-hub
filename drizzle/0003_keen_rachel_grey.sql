DROP INDEX "participants_event_external_id_unique";--> statement-breakpoint
ALTER TABLE "participants" ALTER COLUMN "external_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "participants" ALTER COLUMN "full_name" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "participants" ALTER COLUMN "sex" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "participants" ALTER COLUMN "institution_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "participants" ADD COLUMN "source_row" integer;--> statement-breakpoint
CREATE INDEX "participants_event_external_id_idx" ON "participants" USING btree ("event_id","external_id");