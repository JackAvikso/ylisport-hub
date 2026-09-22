CREATE TABLE "institution_mvp_selections" (
	"event_id" uuid NOT NULL,
	"institution_id" uuid NOT NULL,
	"participant_id" uuid NOT NULL,
	"selected_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "institution_mvp_selections_event_id_institution_id_pk" PRIMARY KEY("event_id","institution_id")
);
--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "representative_awards_locked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "institution_mvp_selections" ADD CONSTRAINT "institution_mvp_selections_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institution_mvp_selections" ADD CONSTRAINT "institution_mvp_selections_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institution_mvp_selections" ADD CONSTRAINT "institution_mvp_selections_participant_id_participants_id_fk" FOREIGN KEY ("participant_id") REFERENCES "public"."participants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institution_mvp_selections" ADD CONSTRAINT "institution_mvp_selections_selected_by_user_id_users_id_fk" FOREIGN KEY ("selected_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "institution_mvp_participant_idx" ON "institution_mvp_selections" USING btree ("event_id","participant_id");