CREATE TABLE "award_review_checks" (
  "event_id" uuid NOT NULL,
  "item_key" varchar(80) NOT NULL,
  "sport_id" uuid,
  "checked_by_user_id" uuid,
  "checked_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "award_review_checks_event_id_item_key_pk" PRIMARY KEY("event_id","item_key")
);--> statement-breakpoint
ALTER TABLE "award_review_checks" ADD CONSTRAINT "award_review_checks_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "award_review_checks" ADD CONSTRAINT "award_review_checks_sport_id_sports_id_fk" FOREIGN KEY ("sport_id") REFERENCES "public"."sports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "award_review_checks" ADD CONSTRAINT "award_review_checks_checked_by_user_id_users_id_fk" FOREIGN KEY ("checked_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
