DROP INDEX "lodging_settings_share_token_unique";--> statement-breakpoint
ALTER TABLE "lodging_settings" DROP COLUMN "share_token";--> statement-breakpoint
ALTER TABLE "lodging_settings" DROP COLUMN "share_created_at";