ALTER TABLE "contacts" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "contacts" ADD COLUMN "phone_kind" text DEFAULT 'mobile' NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "phone_kind" text DEFAULT 'mobile' NOT NULL;