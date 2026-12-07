UPDATE "lodging_bookings"
SET "state" = 'available'
WHERE "state" = 'reserved';
--> statement-breakpoint
ALTER TABLE "lodging_bookings"
ADD CONSTRAINT "lodging_bookings_available_only"
CHECK ("state" = 'available');
