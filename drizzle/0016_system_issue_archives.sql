CREATE TABLE "system_issue_archives" (
  "issue_key" varchar(240) PRIMARY KEY NOT NULL,
  "event_id" uuid NOT NULL,
  "sport_id" uuid,
  "source" varchar(80) NOT NULL,
  "title" text NOT NULL,
  "description" text NOT NULL,
  "href" text NOT NULL,
  "resolved_at" timestamp with time zone DEFAULT now() NOT NULL,
  "resolved_by_user_id" uuid
);--> statement-breakpoint
ALTER TABLE "system_issue_archives" ADD CONSTRAINT "system_issue_archives_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "system_issue_archives" ADD CONSTRAINT "system_issue_archives_sport_id_sports_id_fk" FOREIGN KEY ("sport_id") REFERENCES "public"."sports"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "system_issue_archives" ADD CONSTRAINT "system_issue_archives_resolved_by_user_id_users_id_fk" FOREIGN KEY ("resolved_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "system_issue_archives_event_idx" ON "system_issue_archives" USING btree ("event_id");
