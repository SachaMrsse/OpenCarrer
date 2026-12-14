ALTER TABLE "email_drafts" ADD COLUMN "sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "resumes" ADD COLUMN "kind" text DEFAULT 'cv' NOT NULL;