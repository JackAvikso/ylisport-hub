CREATE TABLE "result_import_errors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sport_id" uuid NOT NULL,
	"source_row" integer NOT NULL,
	"raw_data" jsonb NOT NULL,
	"errors" jsonb NOT NULL,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "result_import_errors" ADD CONSTRAINT "result_import_errors_sport_id_sports_id_fk" FOREIGN KEY ("sport_id") REFERENCES "public"."sports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "result_import_errors_sport_idx" ON "result_import_errors" USING btree ("sport_id","resolved_at");