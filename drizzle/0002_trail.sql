CREATE TABLE "trail" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"khatera_id" uuid NOT NULL,
	"short_id" text NOT NULL,
	"label" text NOT NULL,
	"author_id" uuid,
	"name" text,
	"device" text NOT NULL,
	"ip" text NOT NULL,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "trail" ADD CONSTRAINT "trail_khatera_id_khawater_id_fk" FOREIGN KEY ("khatera_id") REFERENCES "public"."khawater"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trail" ADD CONSTRAINT "trail_author_id_authors_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."authors"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "trail_created_idx" ON "trail" USING btree ("created_at");--> statement-breakpoint
-- Same as every خواطر table: no access through Supabase's public API, only the server.
ALTER TABLE "trail" ENABLE ROW LEVEL SECURITY;
