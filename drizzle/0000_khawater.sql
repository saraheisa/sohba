CREATE TABLE "app_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "authors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text DEFAULT 'guest' NOT NULL,
	"display_name" text,
	"device_token_hash" text,
	"auth_user_id" uuid,
	"merged_into" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "authors_display_name_length" CHECK ("authors"."display_name" is null or char_length("authors"."display_name") between 2 and 30)
);
--> statement-breakpoint
CREATE TABLE "daily_ayat" (
	"day" date PRIMARY KEY NOT NULL,
	"surah" smallint NOT NULL,
	"ayah_from" smallint NOT NULL,
	"ayah_to" smallint NOT NULL,
	"reciter_id" text NOT NULL,
	"notify" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "khatera_ranges" (
	"khatera_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"surah" smallint NOT NULL,
	"ayah_from" smallint NOT NULL,
	"ayah_to" smallint NOT NULL,
	"global_from" smallint NOT NULL,
	"global_to" smallint NOT NULL,
	CONSTRAINT "khatera_ranges_khatera_id_position_pk" PRIMARY KEY("khatera_id","position"),
	CONSTRAINT "khatera_ranges_surah" CHECK ("khatera_ranges"."surah" between 1 and 114),
	CONSTRAINT "khatera_ranges_order" CHECK ("khatera_ranges"."ayah_to" >= "khatera_ranges"."ayah_from" and "khatera_ranges"."ayah_to" - "khatera_ranges"."ayah_from" < 40)
);
--> statement-breakpoint
CREATE TABLE "khawater" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"short_id" text NOT NULL,
	"author_id" uuid NOT NULL,
	"author_name" text,
	"body" text NOT NULL,
	"love_count" bigint DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'published' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "khawater_body_length" CHECK (char_length("khawater"."body") between 10 and 1000)
);
--> statement-breakpoint
CREATE TABLE "loves" (
	"khatera_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "loves_khatera_id_author_id_pk" PRIMARY KEY("khatera_id","author_id")
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"khatera_id" uuid NOT NULL,
	"author_id" uuid,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "shares" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"khatera_id" uuid NOT NULL,
	"channel" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "khatera_ranges" ADD CONSTRAINT "khatera_ranges_khatera_id_khawater_id_fk" FOREIGN KEY ("khatera_id") REFERENCES "public"."khawater"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "khawater" ADD CONSTRAINT "khawater_author_id_authors_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."authors"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loves" ADD CONSTRAINT "loves_khatera_id_khawater_id_fk" FOREIGN KEY ("khatera_id") REFERENCES "public"."khawater"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loves" ADD CONSTRAINT "loves_author_id_authors_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_khatera_id_khawater_id_fk" FOREIGN KEY ("khatera_id") REFERENCES "public"."khawater"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_author_id_authors_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."authors"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shares" ADD CONSTRAINT "shares_khatera_id_khawater_id_fk" FOREIGN KEY ("khatera_id") REFERENCES "public"."khawater"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "authors_device_token_hash_key" ON "authors" USING btree ("device_token_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "authors_auth_user_id_key" ON "authors" USING btree ("auth_user_id");--> statement-breakpoint
CREATE INDEX "khatera_ranges_global_idx" ON "khatera_ranges" USING btree ("global_from","global_to");--> statement-breakpoint
CREATE UNIQUE INDEX "khawater_short_id_key" ON "khawater" USING btree ("short_id");--> statement-breakpoint
CREATE INDEX "khawater_feed_idx" ON "khawater" USING btree ("created_at" DESC NULLS LAST,"id" DESC NULLS LAST) WHERE "khawater"."status" = 'published';--> statement-breakpoint
CREATE INDEX "khawater_loved_idx" ON "khawater" USING btree ("love_count" DESC NULLS LAST,"id" DESC NULLS LAST) WHERE "khawater"."status" = 'published';--> statement-breakpoint
CREATE INDEX "khawater_author_idx" ON "khawater" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "reports_open_idx" ON "reports" USING btree ("khatera_id") WHERE "reports"."resolved_at" is null;