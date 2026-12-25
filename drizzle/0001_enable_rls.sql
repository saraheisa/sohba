-- Row level security on, with no policies: Supabase's public API (anon and authenticated
-- roles) can read and write nothing. The app connects with a server-only database role,
-- which owns the tables and isn't affected.
ALTER TABLE "authors" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "khawater" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "khatera_ranges" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "loves" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "shares" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "reports" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "daily_ayat" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "app_settings" ENABLE ROW LEVEL SECURITY;
