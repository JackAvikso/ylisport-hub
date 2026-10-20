CREATE TABLE "sport_organizer_links" (
  "sport_id" uuid PRIMARY KEY NOT NULL,
  "token" varchar(80),
  "created_at" timestamp with time zone
);--> statement-breakpoint
ALTER TABLE "sport_organizer_links" ADD CONSTRAINT "sport_organizer_links_sport_id_sports_id_fk" FOREIGN KEY ("sport_id") REFERENCES "public"."sports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "sport_organizer_links_token_unique" ON "sport_organizer_links" USING btree ("token");
