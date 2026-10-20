CREATE TYPE "public"."lodging_booking_state" AS ENUM('available', 'reserved');--> statement-breakpoint
CREATE TYPE "public"."lodging_price_group" AS ENUM('hotel_single', 'hotel_double', 'hotel_quad', 'hotel_suite', 'hostel_double', 'hostel_quad', 'hostel_six', 'house');--> statement-breakpoint
CREATE TYPE "public"."lodging_unit_kind" AS ENUM('hotel', 'hostel', 'house');--> statement-breakpoint
CREATE TABLE "lodging_bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"unit_id" uuid NOT NULL,
	"room_id" uuid,
	"lodging_school_id" uuid,
	"state" "lodging_booking_state" DEFAULT 'available' NOT NULL,
	"price_override_cents" integer,
	"wants_thursday" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lodging_event_prices" (
	"event_id" uuid NOT NULL,
	"price_group" "lodging_price_group" NOT NULL,
	"price_cents" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lodging_event_prices_event_id_price_group_pk" PRIMARY KEY("event_id","price_group")
);
--> statement-breakpoint
CREATE TABLE "lodging_guests" (
	"event_id" uuid NOT NULL,
	"room_id" uuid NOT NULL,
	"slot_number" integer NOT NULL,
	"full_name" varchar(240) NOT NULL,
	"updated_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lodging_guests_event_id_room_id_slot_number_pk" PRIMARY KEY("event_id","room_id","slot_number")
);
--> statement-breakpoint
CREATE TABLE "lodging_representative_assignments" (
	"event_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"lodging_school_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lodging_representative_assignments_event_id_user_id_pk" PRIMARY KEY("event_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "lodging_room_details" (
	"event_id" uuid NOT NULL,
	"room_id" uuid NOT NULL,
	"info" text,
	"extra_bed" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lodging_room_details_event_id_room_id_pk" PRIMARY KEY("event_id","room_id")
);
--> statement-breakpoint
CREATE TABLE "lodging_rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"unit_id" uuid NOT NULL,
	"room_number" varchar(40) NOT NULL,
	"floor" varchar(80),
	"room_type" varchar(160) NOT NULL,
	"capacity" integer NOT NULL,
	"price_group" "lodging_price_group" NOT NULL,
	"large_room_note" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lodging_schools" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"name" varchar(240) NOT NULL,
	"normalized_name" varchar(240) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lodging_settings" (
	"event_id" uuid PRIMARY KEY NOT NULL,
	"representative_open" boolean DEFAULT false NOT NULL,
	"share_token" varchar(80),
	"share_created_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lodging_units" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(160) NOT NULL,
	"kind" "lodging_unit_kind" NOT NULL,
	"display_order" integer NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "lodging_bookings" ADD CONSTRAINT "lodging_bookings_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodging_bookings" ADD CONSTRAINT "lodging_bookings_unit_id_lodging_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."lodging_units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodging_bookings" ADD CONSTRAINT "lodging_bookings_room_id_lodging_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."lodging_rooms"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodging_bookings" ADD CONSTRAINT "lodging_bookings_lodging_school_id_lodging_schools_id_fk" FOREIGN KEY ("lodging_school_id") REFERENCES "public"."lodging_schools"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodging_event_prices" ADD CONSTRAINT "lodging_event_prices_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodging_guests" ADD CONSTRAINT "lodging_guests_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodging_guests" ADD CONSTRAINT "lodging_guests_room_id_lodging_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."lodging_rooms"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodging_guests" ADD CONSTRAINT "lodging_guests_updated_by_user_id_users_id_fk" FOREIGN KEY ("updated_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodging_representative_assignments" ADD CONSTRAINT "lodging_representative_assignments_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodging_representative_assignments" ADD CONSTRAINT "lodging_representative_assignments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodging_representative_assignments" ADD CONSTRAINT "lodging_representative_assignments_lodging_school_id_lodging_schools_id_fk" FOREIGN KEY ("lodging_school_id") REFERENCES "public"."lodging_schools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodging_room_details" ADD CONSTRAINT "lodging_room_details_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodging_room_details" ADD CONSTRAINT "lodging_room_details_room_id_lodging_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."lodging_rooms"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodging_rooms" ADD CONSTRAINT "lodging_rooms_unit_id_lodging_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."lodging_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodging_schools" ADD CONSTRAINT "lodging_schools_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodging_settings" ADD CONSTRAINT "lodging_settings_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "lodging_bookings_event_room_unique" ON "lodging_bookings" USING btree ("event_id","room_id") WHERE "lodging_bookings"."room_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "lodging_bookings_event_house_unique" ON "lodging_bookings" USING btree ("event_id","unit_id") WHERE "lodging_bookings"."room_id" is null;--> statement-breakpoint
CREATE INDEX "lodging_bookings_school_idx" ON "lodging_bookings" USING btree ("event_id","lodging_school_id");--> statement-breakpoint
CREATE INDEX "lodging_guests_event_idx" ON "lodging_guests" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "lodging_representative_school_idx" ON "lodging_representative_assignments" USING btree ("event_id","lodging_school_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lodging_rooms_unit_number_unique" ON "lodging_rooms" USING btree ("unit_id","room_number");--> statement-breakpoint
CREATE INDEX "lodging_rooms_unit_idx" ON "lodging_rooms" USING btree ("unit_id","active");--> statement-breakpoint
CREATE UNIQUE INDEX "lodging_schools_event_name_unique" ON "lodging_schools" USING btree ("event_id","normalized_name");--> statement-breakpoint
CREATE UNIQUE INDEX "lodging_settings_share_token_unique" ON "lodging_settings" USING btree ("share_token");--> statement-breakpoint
CREATE UNIQUE INDEX "lodging_units_name_unique" ON "lodging_units" USING btree ("name");--> statement-breakpoint
CREATE UNIQUE INDEX "lodging_units_order_unique" ON "lodging_units" USING btree ("display_order");