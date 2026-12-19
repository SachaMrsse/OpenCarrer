ALTER TABLE "applications" ADD COLUMN "next_step_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "next_step_note" text;--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "calendar_uid" text;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "is_core" boolean DEFAULT false NOT NULL;