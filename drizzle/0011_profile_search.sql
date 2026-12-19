ALTER TABLE "profiles" ADD COLUMN "search_type" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "search_detail" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "search_start" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "search_duration" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "signature_fields" text[] DEFAULT '{phone,linkedin}'::text[] NOT NULL;