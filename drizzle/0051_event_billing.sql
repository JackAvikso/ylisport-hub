CREATE TABLE "billing_payments" (
	"event_id" uuid NOT NULL,
	"school_id" uuid NOT NULL,
	"received_cents" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "billing_payments_event_id_school_id_pk" PRIMARY KEY("event_id","school_id"),
	CONSTRAINT "billing_payments_received_nonnegative" CHECK ("billing_payments"."received_cents" >= 0)
);
--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "individual_billing_price_cents" integer;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "team_billing_price_cents" integer;--> statement-breakpoint
ALTER TABLE "sports" ADD COLUMN "billing_price_cents" integer;--> statement-breakpoint
ALTER TABLE "billing_payments" ADD CONSTRAINT "billing_payments_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "billing_payments" ADD CONSTRAINT "billing_payments_school_id_school_catalog_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school_catalog"("id") ON DELETE restrict ON UPDATE no action;