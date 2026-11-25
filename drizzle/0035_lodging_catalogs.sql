CREATE TABLE "lodging_catalogs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(160) NOT NULL,
	"normalized_name" varchar(160) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
INSERT INTO "lodging_catalogs" ("id", "name", "normalized_name") VALUES ('00000000-0000-4000-8000-000000000001', 'Kääriku', 'kääriku');
--> statement-breakpoint
DROP INDEX "lodging_units_name_unique";--> statement-breakpoint
DROP INDEX "lodging_units_order_unique";--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "lodging_catalog_id" uuid DEFAULT '00000000-0000-4000-8000-000000000001' NOT NULL;--> statement-breakpoint
ALTER TABLE "lodging_units" ADD COLUMN "catalog_id" uuid DEFAULT '00000000-0000-4000-8000-000000000001' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "lodging_catalogs_name_unique" ON "lodging_catalogs" USING btree ("normalized_name");--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_lodging_catalog_id_lodging_catalogs_id_fk" FOREIGN KEY ("lodging_catalog_id") REFERENCES "public"."lodging_catalogs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodging_units" ADD CONSTRAINT "lodging_units_catalog_id_lodging_catalogs_id_fk" FOREIGN KEY ("catalog_id") REFERENCES "public"."lodging_catalogs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "lodging_units_name_unique" ON "lodging_units" USING btree ("catalog_id","name");--> statement-breakpoint
CREATE UNIQUE INDEX "lodging_units_order_unique" ON "lodging_units" USING btree ("catalog_id","display_order");