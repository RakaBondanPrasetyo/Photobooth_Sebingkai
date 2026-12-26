ALTER TABLE "shares" ADD COLUMN "decided_at" timestamp with time zone;--> statement-breakpoint
UPDATE "shares" SET "decided_at" = "approved_at" WHERE "approved_at" IS NOT NULL;
