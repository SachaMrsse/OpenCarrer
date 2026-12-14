ALTER TABLE "companies" ADD COLUMN "country" text;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "tier" text;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "target" text;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "priority" text;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "score" integer;--> statement-breakpoint
CREATE INDEX "companies_user_tier_idx" ON "companies" USING btree ("user_id","tier");