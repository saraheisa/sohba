import { sql } from "drizzle-orm";
import {
  bigint,
  bigserial,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * خواطر tables. Only verse keys are stored here: the Quran text always comes from the API.
 * Generate migrations with `npm run db:generate`, apply with `npm run db:migrate`.
 */

export const authors = pgTable(
  "authors",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: text("kind", { enum: ["guest", "member"] }).notNull().default("guest"),
    displayName: text("display_name"),
    /** HMAC of the guest cookie; the cookie itself is never stored. */
    deviceTokenHash: text("device_token_hash"),
    /** Filled when login arrives. */
    authUserId: uuid("auth_user_id"),
    /** A guest merged into a member after she signs in on the same device. */
    mergedInto: uuid("merged_into"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("authors_device_token_hash_key").on(table.deviceTokenHash),
    uniqueIndex("authors_auth_user_id_key").on(table.authUserId),
    check("authors_display_name_length", sql`${table.displayName} is null or char_length(${table.displayName}) between 2 and 30`),
  ],
);

export const khawater = pgTable(
  "khawater",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    shortId: text("short_id").notNull(),
    authorId: uuid("author_id")
      .notNull()
      .references(() => authors.id),
    /** Name shown on this khatera; null = posted without a name. */
    authorName: text("author_name"),
    body: text("body").notNull(),
    loveCount: bigint("love_count", { mode: "number" }).notNull().default(0),
    status: text("status", { enum: ["pending", "published", "hidden", "deleted"] })
      .notNull()
      .default("published"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("khawater_short_id_key").on(table.shortId),
    index("khawater_feed_idx")
      .on(table.createdAt.desc(), table.id.desc())
      .where(sql`${table.status} = 'published'`),
    index("khawater_loved_idx")
      .on(table.loveCount.desc(), table.id.desc())
      .where(sql`${table.status} = 'published'`),
    index("khawater_author_idx").on(table.authorId),
    check("khawater_body_length", sql`char_length(${table.body}) between 10 and 1000`),
  ],
);

/** One row per contiguous run of ayat; keys only. */
export const khateraRanges = pgTable(
  "khatera_ranges",
  {
    khateraId: uuid("khatera_id")
      .notNull()
      .references(() => khawater.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    surah: smallint("surah").notNull(),
    ayahFrom: smallint("ayah_from").notNull(),
    ayahTo: smallint("ayah_to").notNull(),
    /** 1..6236, for "all khawater on this ayah" across surah boundaries. */
    globalFrom: smallint("global_from").notNull(),
    globalTo: smallint("global_to").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.khateraId, table.position] }),
    index("khatera_ranges_global_idx").on(table.globalFrom, table.globalTo),
    check("khatera_ranges_surah", sql`${table.surah} between 1 and 114`),
    check("khatera_ranges_order", sql`${table.ayahTo} >= ${table.ayahFrom} and ${table.ayahTo} - ${table.ayahFrom} < 40`),
  ],
);

export const loves = pgTable(
  "loves",
  {
    khateraId: uuid("khatera_id")
      .notNull()
      .references(() => khawater.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => authors.id, { onDelete: "cascade" }),
    count: integer("count").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.khateraId, table.authorId] })],
);

export const shares = pgTable("shares", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  khateraId: uuid("khatera_id")
    .notNull()
    .references(() => khawater.id, { onDelete: "cascade" }),
  channel: text("channel").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const reports = pgTable(
  "reports",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    khateraId: uuid("khatera_id")
      .notNull()
      .references(() => khawater.id, { onDelete: "cascade" }),
    authorId: uuid("author_id").references(() => authors.id, { onDelete: "set null" }),
    reason: text("reason", { enum: ["inappropriate", "wrong-ayah", "duplicate", "other"] }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (table) => [index("reports_open_idx").on(table.khateraId).where(sql`${table.resolvedAt} is null`)],
);

export const dailyAyat = pgTable("daily_ayat", {
  /** Cairo calendar day. */
  day: date("day", { mode: "string" }).primaryKey(),
  surah: smallint("surah").notNull(),
  ayahFrom: smallint("ayah_from").notNull(),
  ayahTo: smallint("ayah_to").notNull(),
  /** Reciter chosen in «القارئ» when the day was saved, so past days keep their voice. */
  reciterId: text("reciter_id").notNull(),
  notify: boolean("notify").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** «السجل»: private record of who posted and reported, read only by the second secret page. */
export const trail = pgTable(
  "trail",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: text("kind", { enum: ["khatera", "report"] }).notNull(),
    khateraId: uuid("khatera_id")
      .notNull()
      .references(() => khawater.id, { onDelete: "cascade" }),
    shortId: text("short_id").notNull(),
    label: text("label").notNull(),
    authorId: uuid("author_id").references(() => authors.id, { onDelete: "set null" }),
    name: text("name"),
    device: text("device").notNull(),
    ip: text("ip").notNull(),
    reason: text("reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("trail_created_idx").on(table.createdAt)],
);
