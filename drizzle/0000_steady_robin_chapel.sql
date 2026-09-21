CREATE TYPE "public"."combined_primary" AS ENUM('points', 'time');--> statement-breakpoint
CREATE TYPE "public"."entry_category" AS ENUM('M', 'N', 'mixed');--> statement-breakpoint
CREATE TYPE "public"."entry_kind" AS ENUM('individual', 'team');--> statement-breakpoint
CREATE TYPE "public"."entry_status" AS ENUM('registered', 'withdrawn');--> statement-breakpoint
CREATE TYPE "public"."event_role" AS ENUM('admin', 'entrant', 'representative');--> statement-breakpoint
CREATE TYPE "public"."event_status" AS ENUM('draft', 'active', 'finished');--> statement-breakpoint
CREATE TYPE "public"."export_format" AS ENUM('xlsx', 'pdf', 'zip');--> statement-breakpoint
CREATE TYPE "public"."export_state" AS ENUM('queued', 'running', 'completed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."publication_kind" AS ENUM('sport', 'performance', 'activity');--> statement-breakpoint
CREATE TYPE "public"."publication_state" AS ENUM('hidden', 'preliminary', 'final');--> statement-breakpoint
CREATE TYPE "public"."result_status" AS ENUM('missing', 'valid', 'dsq', 'dns');--> statement-breakpoint
CREATE TYPE "public"."result_type" AS ENUM('points', 'manual_place', 'time', 'points_and_time');--> statement-breakpoint
CREATE TYPE "public"."sex" AS ENUM('M', 'N');--> statement-breakpoint
CREATE TYPE "public"."sex_mode" AS ENUM('mixed', 'separate');--> statement-breakpoint
CREATE TYPE "public"."sort_direction" AS ENUM('ascending', 'descending');--> statement-breakpoint
CREATE TYPE "public"."sport_form" AS ENUM('individual', 'team');--> statement-breakpoint
CREATE TYPE "public"."user_status" AS ENUM('active', 'blocked');--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"event_id" uuid,
	"actor_user_id" uuid,
	"action" varchar(120) NOT NULL,
	"entity_type" varchar(80) NOT NULL,
	"entity_id" text,
	"previous_value" jsonb,
	"next_value" jsonb,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sport_id" uuid NOT NULL,
	"kind" "entry_kind" NOT NULL,
	"team_name" varchar(240),
	"normalized_team_name" varchar(240),
	"represented_institution_id" uuid,
	"category" "entry_category" NOT NULL,
	"status" "entry_status" DEFAULT 'registered' NOT NULL,
	"registered_by_user_id" uuid,
	"registration_warning_codes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "entry_members" (
	"entry_id" uuid NOT NULL,
	"participant_id" uuid NOT NULL,
	"member_order" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "entry_members_entry_id_participant_id_pk" PRIMARY KEY("entry_id","participant_id")
);
--> statement-breakpoint
CREATE TABLE "event_users" (
	"event_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "event_role" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "event_users_event_id_user_id_pk" PRIMARY KEY("event_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(240) NOT NULL,
	"public_slug" varchar(160) NOT NULL,
	"description" text,
	"location" varchar(240),
	"logo_path" text,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"status" "event_status" DEFAULT 'draft' NOT NULL,
	"representative_registration_open" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "export_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"requested_by_user_id" uuid,
	"format" "export_format" NOT NULL,
	"state" "export_state" DEFAULT 'queued' NOT NULL,
	"input_version" integer NOT NULL,
	"file_path" text,
	"error_message" text,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "institutions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"name" varchar(240) NOT NULL,
	"normalized_name" varchar(240) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "participants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"external_id" varchar(80) NOT NULL,
	"full_name" varchar(240) NOT NULL,
	"sex" "sex" NOT NULL,
	"institution_id" uuid NOT NULL,
	"comment" text,
	"has_import_error" boolean DEFAULT false NOT NULL,
	"import_errors" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "publications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"sport_id" uuid,
	"kind" "publication_kind" NOT NULL,
	"state" "publication_state" DEFAULT 'hidden' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"snapshot" jsonb,
	"published_at" timestamp with time zone,
	"published_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "registration_limits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sport_id" uuid NOT NULL,
	"institution_id" uuid NOT NULL,
	"category" "entry_category" NOT NULL,
	"maximum_entries" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "representative_assignments" (
	"event_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"institution_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "representative_assignments_event_id_user_id_pk" PRIMARY KEY("event_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "results" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entry_id" uuid NOT NULL,
	"status" "result_status" DEFAULT 'missing' NOT NULL,
	"points" numeric(18, 4),
	"manual_place" integer,
	"start_centiseconds" integer,
	"finish_centiseconds" integer,
	"elapsed_centiseconds" integer,
	"rank_from" integer,
	"rank_to" integer,
	"performance_points" numeric(8, 2),
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sport_locks" (
	"sport_id" uuid PRIMARY KEY NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"acquired_at" timestamp with time zone DEFAULT now() NOT NULL,
	"heartbeat_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"name" varchar(240) NOT NULL,
	"normalized_name" varchar(240) NOT NULL,
	"display_order" integer NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"form" "sport_form" NOT NULL,
	"sex_mode" "sex_mode" NOT NULL,
	"team_max_size" integer,
	"result_type" "result_type" NOT NULL,
	"points_direction" "sort_direction",
	"combined_primary" "combined_primary",
	"time_has_separate_start" boolean DEFAULT false NOT NULL,
	"include_in_performance" boolean DEFAULT true NOT NULL,
	"open_to_representatives" boolean DEFAULT false NOT NULL,
	"registration_paused" boolean DEFAULT false NOT NULL,
	"settings_locked" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" varchar(120) NOT NULL,
	"password_hash" text NOT NULL,
	"status" "user_status" DEFAULT 'active' NOT NULL,
	"must_change_password" boolean DEFAULT true NOT NULL,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_sport_id_sports_id_fk" FOREIGN KEY ("sport_id") REFERENCES "public"."sports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_represented_institution_id_institutions_id_fk" FOREIGN KEY ("represented_institution_id") REFERENCES "public"."institutions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_registered_by_user_id_users_id_fk" FOREIGN KEY ("registered_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entry_members" ADD CONSTRAINT "entry_members_entry_id_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entry_members" ADD CONSTRAINT "entry_members_participant_id_participants_id_fk" FOREIGN KEY ("participant_id") REFERENCES "public"."participants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_users" ADD CONSTRAINT "event_users_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_users" ADD CONSTRAINT "event_users_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "export_jobs" ADD CONSTRAINT "export_jobs_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "export_jobs" ADD CONSTRAINT "export_jobs_requested_by_user_id_users_id_fk" FOREIGN KEY ("requested_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions" ADD CONSTRAINT "institutions_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participants" ADD CONSTRAINT "participants_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participants" ADD CONSTRAINT "participants_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publications" ADD CONSTRAINT "publications_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publications" ADD CONSTRAINT "publications_sport_id_sports_id_fk" FOREIGN KEY ("sport_id") REFERENCES "public"."sports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publications" ADD CONSTRAINT "publications_published_by_user_id_users_id_fk" FOREIGN KEY ("published_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_limits" ADD CONSTRAINT "registration_limits_sport_id_sports_id_fk" FOREIGN KEY ("sport_id") REFERENCES "public"."sports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_limits" ADD CONSTRAINT "registration_limits_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "representative_assignments" ADD CONSTRAINT "representative_assignments_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "representative_assignments" ADD CONSTRAINT "representative_assignments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "representative_assignments" ADD CONSTRAINT "representative_assignments_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "results" ADD CONSTRAINT "results_entry_id_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sport_locks" ADD CONSTRAINT "sport_locks_sport_id_sports_id_fk" FOREIGN KEY ("sport_id") REFERENCES "public"."sports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sport_locks" ADD CONSTRAINT "sport_locks_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sport_locks" ADD CONSTRAINT "sport_locks_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sports" ADD CONSTRAINT "sports_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_logs_event_created_idx" ON "audit_logs" USING btree ("event_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "entries_sport_team_name_unique" ON "entries" USING btree ("sport_id","normalized_team_name");--> statement-breakpoint
CREATE INDEX "entries_sport_category_idx" ON "entries" USING btree ("sport_id","category");--> statement-breakpoint
CREATE INDEX "entries_represented_institution_idx" ON "entries" USING btree ("sport_id","represented_institution_id");--> statement-breakpoint
CREATE UNIQUE INDEX "entry_members_order_unique" ON "entry_members" USING btree ("entry_id","member_order");--> statement-breakpoint
CREATE INDEX "entry_members_participant_idx" ON "entry_members" USING btree ("participant_id");--> statement-breakpoint
CREATE INDEX "event_users_role_idx" ON "event_users" USING btree ("event_id","role");--> statement-breakpoint
CREATE UNIQUE INDEX "events_public_slug_unique" ON "events" USING btree ("public_slug");--> statement-breakpoint
CREATE INDEX "export_jobs_state_idx" ON "export_jobs" USING btree ("state","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "institutions_event_name_unique" ON "institutions" USING btree ("event_id","normalized_name");--> statement-breakpoint
CREATE UNIQUE INDEX "participants_event_external_id_unique" ON "participants" USING btree ("event_id","external_id");--> statement-breakpoint
CREATE INDEX "participants_event_name_idx" ON "participants" USING btree ("event_id","full_name");--> statement-breakpoint
CREATE INDEX "participants_event_institution_idx" ON "participants" USING btree ("event_id","institution_id");--> statement-breakpoint
CREATE INDEX "publications_event_kind_idx" ON "publications" USING btree ("event_id","kind","state");--> statement-breakpoint
CREATE UNIQUE INDEX "registration_limits_scope_unique" ON "registration_limits" USING btree ("sport_id","institution_id","category");--> statement-breakpoint
CREATE INDEX "representative_assignments_institution_idx" ON "representative_assignments" USING btree ("event_id","institution_id");--> statement-breakpoint
CREATE UNIQUE INDEX "results_entry_unique" ON "results" USING btree ("entry_id");--> statement-breakpoint
CREATE INDEX "results_status_idx" ON "results" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "sessions_token_hash_unique" ON "sessions" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sport_locks_expiry_idx" ON "sport_locks" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "sports_event_name_unique" ON "sports" USING btree ("event_id","normalized_name");--> statement-breakpoint
CREATE UNIQUE INDEX "sports_event_order_unique" ON "sports" USING btree ("event_id","display_order");--> statement-breakpoint
CREATE INDEX "sports_event_start_idx" ON "sports" USING btree ("event_id","starts_at");--> statement-breakpoint
CREATE UNIQUE INDEX "users_username_unique" ON "users" USING btree ("username");