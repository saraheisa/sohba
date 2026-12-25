import { and, asc, count, desc, eq, gte, inArray, isNull, lte, ne, sql, type SQL } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { type AyahRange, globalSpan } from "../../domain/ayah-range";
import type { Author } from "../../domain/author";
import type { DailyAyah } from "../../domain/daily-ayah";
import type { Khatera, KhateraStatus } from "../../domain/khatera";
import { DEFAULT_RECITER_ID } from "../../domain/reciters";
import type { ReportReason } from "../../domain/report";
import type { NewTrailEntry, TrailEntry } from "../../domain/trail";
import type {
  AppSettings,
  AuthorRepository,
  DailyAyahRepository,
  FeedQuery,
  KhateraPatch,
  KhateraRepository,
  NewAuthor,
  NewKhatera,
  Page,
  ReportedKhatera,
  SettingsRepository,
  TrailRepository,
} from "../../application/ports/repositories";
import { decodeCursor, encodeCursor } from "../cursor";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

type KhateraRow = typeof schema.khawater.$inferSelect;
type RangeRow = typeof schema.khateraRanges.$inferSelect;

function toKhatera(row: KhateraRow, ranges: RangeRow[]): Khatera {
  return {
    id: row.id,
    shortId: row.shortId,
    authorId: row.authorId,
    authorName: row.authorName,
    body: row.body,
    ranges: ranges
      .sort((a, b) => a.position - b.position)
      .map((range) => ({ surah: range.surah, from: range.ayahFrom, to: range.ayahTo })),
    loveCount: Number(row.loveCount),
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function rangeRows(khateraId: string, ranges: readonly AyahRange[]) {
  return ranges.map((range, position) => {
    const span = globalSpan(range);
    return {
      khateraId,
      position,
      surah: range.surah,
      ayahFrom: range.from,
      ayahTo: range.to,
      globalFrom: span.from,
      globalTo: span.to,
    };
  });
}

/** khawater that have at least one range overlapping `range`. */
function overlapping(range: AyahRange): SQL {
  const span = globalSpan(range);
  return sql`exists (select 1 from ${schema.khateraRanges} r where r.khatera_id = ${schema.khawater.id} and r.global_from <= ${span.to} and r.global_to >= ${span.from})`;
}

export class DrizzleKhateraRepository implements KhateraRepository {
  constructor(private readonly db: Database) {}

  private async withRanges(rows: KhateraRow[]): Promise<Khatera[]> {
    if (rows.length === 0) return [];
    const ranges = await this.db
      .select()
      .from(schema.khateraRanges)
      .where(inArray(schema.khateraRanges.khateraId, rows.map((row) => row.id)));
    return rows.map((row) => toKhatera(row, ranges.filter((range) => range.khateraId === row.id)));
  }

  private async one(where: SQL): Promise<Khatera | null> {
    const rows = await this.db.select().from(schema.khawater).where(where).limit(1);
    return (await this.withRanges(rows))[0] ?? null;
  }

  async create(input: NewKhatera): Promise<Khatera> {
    return this.db.transaction(async (tx) => {
      // Set in the app (millisecond precision) so keyset cursors round-trip exactly.
      const at = new Date();
      const [row] = await tx
        .insert(schema.khawater)
        .values({
          shortId: input.shortId,
          authorId: input.authorId,
          authorName: input.authorName,
          body: input.body,
          status: input.status,
          createdAt: at,
          updatedAt: at,
        })
        .returning();
      const ranges = rangeRows(row!.id, input.ranges);
      await tx.insert(schema.khateraRanges).values(ranges);
      return toKhatera(row!, ranges);
    });
  }

  findById(id: string) {
    return this.one(eq(schema.khawater.id, id));
  }

  findByShortId(shortId: string) {
    return this.one(eq(schema.khawater.shortId, shortId));
  }

  async update(id: string, patch: KhateraPatch): Promise<Khatera | null> {
    return this.db.transaction(async (tx) => {
      const values: Partial<typeof schema.khawater.$inferInsert> = { updatedAt: new Date() };
      if (patch.body !== undefined) values.body = patch.body;
      if (patch.authorName !== undefined) values.authorName = patch.authorName;
      if (patch.status !== undefined) values.status = patch.status;
      const [row] = await tx.update(schema.khawater).set(values).where(eq(schema.khawater.id, id)).returning();
      if (!row) return null;
      if (patch.ranges) {
        await tx.delete(schema.khateraRanges).where(eq(schema.khateraRanges.khateraId, id));
        await tx.insert(schema.khateraRanges).values(rangeRows(id, patch.ranges));
      }
      const ranges = await tx.select().from(schema.khateraRanges).where(eq(schema.khateraRanges.khateraId, id));
      return toKhatera(row, ranges);
    });
  }

  async feed(query: FeedQuery): Promise<Page<Khatera>> {
    const loved = query.sort === "loved";
    const sortColumn = loved ? schema.khawater.loveCount : schema.khawater.createdAt;
    const conditions: SQL[] = [eq(schema.khawater.status, "published")];
    if (query.on) conditions.push(overlapping(query.on));
    const after = query.cursor ? decodeCursor(query.cursor) : null;
    if (after) {
      // Raw sql params skip the column's type mapping, so pass plain values with casts.
      const value = loved ? sql`${after.value}::bigint` : sql`${new Date(after.value).toISOString()}::timestamptz`;
      conditions.push(sql`(${sortColumn}, ${schema.khawater.id}) < (${value}, ${after.id}::uuid)`);
    }

    const rows = await this.db
      .select()
      .from(schema.khawater)
      .where(and(...conditions))
      .orderBy(desc(sortColumn), desc(schema.khawater.id))
      .limit(query.limit + 1);

    const pageRows = rows.slice(0, query.limit);
    const last = pageRows[pageRows.length - 1];
    const nextCursor =
      rows.length > query.limit && last
        ? encodeCursor({ value: loved ? Number(last.loveCount) : last.createdAt.getTime(), id: last.id })
        : null;
    return { items: await this.withRanges(pageRows), nextCursor };
  }

  async neighbors(khatera: Khatera) {
    const at = sql`${khatera.createdAt.toISOString()}::timestamptz`;
    const id = sql`${khatera.id}::uuid`;
    const pick = (after: boolean) =>
      this.db
        .select({ shortId: schema.khawater.shortId })
        .from(schema.khawater)
        .where(
          and(
            eq(schema.khawater.status, "published"),
            after
              ? sql`(${schema.khawater.createdAt}, ${schema.khawater.id}) > (${at}, ${id})`
              : sql`(${schema.khawater.createdAt}, ${schema.khawater.id}) < (${at}, ${id})`,
          ),
        )
        .orderBy(
          ...(after
            ? [asc(schema.khawater.createdAt), asc(schema.khawater.id)]
            : [desc(schema.khawater.createdAt), desc(schema.khawater.id)]),
        )
        .limit(1);
    const [[newer], [older]] = await Promise.all([pick(true), pick(false)]);
    return { newer: newer?.shortId ?? null, older: older?.shortId ?? null };
  }

  async onAyah(range: AyahRange, limit: number) {
    const where = and(eq(schema.khawater.status, "published"), overlapping(range));
    const [rows, [{ total } = { total: 0 }]] = await Promise.all([
      this.db
        .select()
        .from(schema.khawater)
        .where(where)
        .orderBy(desc(schema.khawater.loveCount), desc(schema.khawater.createdAt))
        .limit(limit),
      this.db.select({ total: count() }).from(schema.khawater).where(where),
    ]);
    return { items: await this.withRanges(rows), total: Number(total) };
  }

  async countPublishedSince(since: Date) {
    const [row] = await this.db
      .select({ total: count() })
      .from(schema.khawater)
      .where(and(eq(schema.khawater.status, "published"), gte(schema.khawater.createdAt, since)));
    return Number(row?.total ?? 0);
  }

  async countByAuthor(authorId: string, statuses: KhateraStatus[]) {
    const [row] = await this.db
      .select({ total: count() })
      .from(schema.khawater)
      .where(and(eq(schema.khawater.authorId, authorId), inArray(schema.khawater.status, statuses)));
    return Number(row?.total ?? 0);
  }

  async addLoves(khateraId: string, authorId: string, delta: number): Promise<number | null> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(schema.khawater)
        .set({ loveCount: sql`${schema.khawater.loveCount} + ${delta}` })
        .where(eq(schema.khawater.id, khateraId))
        .returning({ loveCount: schema.khawater.loveCount });
      if (!row) return null;
      await tx
        .insert(schema.loves)
        .values({ khateraId, authorId, count: delta })
        .onConflictDoUpdate({
          target: [schema.loves.khateraId, schema.loves.authorId],
          set: { count: sql`${schema.loves.count} + ${delta}`, updatedAt: new Date() },
        });
      return Number(row.loveCount);
    });
  }

  async lovesBy(authorId: string, khateraIds: string[]) {
    if (khateraIds.length === 0) return new Map<string, number>();
    const rows = await this.db
      .select({ khateraId: schema.loves.khateraId, count: schema.loves.count })
      .from(schema.loves)
      .where(and(eq(schema.loves.authorId, authorId), inArray(schema.loves.khateraId, khateraIds)));
    return new Map(rows.map((row) => [row.khateraId, row.count]));
  }

  async recordShare(khateraId: string, channel: string) {
    await this.db.insert(schema.shares).values({ khateraId, channel });
  }

  async addReport(khateraId: string, authorId: string | null, reason: ReportReason) {
    await this.db.insert(schema.reports).values({ khateraId, authorId, reason });
    const [row] = await this.db
      .select({ total: count() })
      .from(schema.reports)
      .where(and(eq(schema.reports.khateraId, khateraId), isNull(schema.reports.resolvedAt)));
    return Number(row?.total ?? 0);
  }

  async openReports(limit: number): Promise<ReportedKhatera[]> {
    const rows = await this.db
      .select({ report: schema.reports, khatera: schema.khawater })
      .from(schema.reports)
      .innerJoin(schema.khawater, eq(schema.reports.khateraId, schema.khawater.id))
      .where(and(isNull(schema.reports.resolvedAt), ne(schema.khawater.status, "deleted")))
      .orderBy(desc(schema.reports.createdAt))
      .limit(500);

    const grouped = new Map<string, { khatera: KhateraRow; reasons: Partial<Record<ReportReason, number>>; open: number; last: Date }>();
    for (const { report, khatera } of rows) {
      const entry = grouped.get(khatera.id) ?? { khatera, reasons: {}, open: 0, last: report.createdAt };
      entry.reasons[report.reason] = (entry.reasons[report.reason] ?? 0) + 1;
      entry.open += 1;
      grouped.set(khatera.id, entry);
    }
    const entries = [...grouped.values()].slice(0, limit);
    const khawater = await this.withRanges(entries.map((entry) => entry.khatera));
    return entries.map((entry, index) => ({
      khatera: khawater[index]!,
      reasons: entry.reasons,
      openReports: entry.open,
      lastReportAt: entry.last,
    }));
  }

  async pending(limit: number) {
    const rows = await this.db
      .select()
      .from(schema.khawater)
      .where(eq(schema.khawater.status, "pending"))
      .orderBy(asc(schema.khawater.createdAt))
      .limit(limit);
    return this.withRanges(rows);
  }

  async resolveReports(khateraId: string) {
    await this.db
      .update(schema.reports)
      .set({ resolvedAt: new Date() })
      .where(and(eq(schema.reports.khateraId, khateraId), isNull(schema.reports.resolvedAt)));
  }
}

export class DrizzleAuthorRepository implements AuthorRepository {
  constructor(private readonly db: Database) {}

  private toAuthor(row: typeof schema.authors.$inferSelect): Author {
    return { id: row.id, kind: row.kind, displayName: row.displayName, createdAt: row.createdAt };
  }

  async create(input: NewAuthor) {
    const [row] = await this.db.insert(schema.authors).values(input).returning();
    return this.toAuthor(row!);
  }

  async findById(id: string) {
    const [row] = await this.db.select().from(schema.authors).where(eq(schema.authors.id, id)).limit(1);
    return row ? this.toAuthor(row) : null;
  }

  async findByDeviceTokenHash(hash: string) {
    const [row] = await this.db.select().from(schema.authors).where(eq(schema.authors.deviceTokenHash, hash)).limit(1);
    return row ? this.toAuthor(row) : null;
  }

  async setDisplayName(id: string, name: string | null) {
    await this.db.update(schema.authors).set({ displayName: name }).where(eq(schema.authors.id, id));
  }
}

export class DrizzleDailyAyahRepository implements DailyAyahRepository {
  constructor(private readonly db: Database) {}

  private toDailyAyah(row: typeof schema.dailyAyat.$inferSelect): DailyAyah {
    return {
      day: row.day,
      range: { surah: row.surah, from: row.ayahFrom, to: row.ayahTo },
      reciterId: row.reciterId,
      notify: row.notify,
      updatedAt: row.updatedAt,
    };
  }

  async get(day: string) {
    const [row] = await this.db.select().from(schema.dailyAyat).where(eq(schema.dailyAyat.day, day)).limit(1);
    return row ? this.toDailyAyah(row) : null;
  }

  async latestOnOrBefore(day: string) {
    const [row] = await this.db
      .select()
      .from(schema.dailyAyat)
      .where(lte(schema.dailyAyat.day, day))
      .orderBy(desc(schema.dailyAyat.day))
      .limit(1);
    return row ? this.toDailyAyah(row) : null;
  }

  async upsert(value: Omit<DailyAyah, "updatedAt">) {
    const values = {
      day: value.day,
      surah: value.range.surah,
      ayahFrom: value.range.from,
      ayahTo: value.range.to,
      reciterId: value.reciterId,
      notify: value.notify,
      updatedAt: new Date(),
    };
    const [row] = await this.db
      .insert(schema.dailyAyat)
      .values(values)
      .onConflictDoUpdate({ target: schema.dailyAyat.day, set: values })
      .returning();
    return this.toDailyAyah(row!);
  }

  async remove(day: string) {
    await this.db.delete(schema.dailyAyat).where(eq(schema.dailyAyat.day, day));
  }

  async between(fromDay: string, toDay: string) {
    const rows = await this.db
      .select()
      .from(schema.dailyAyat)
      .where(and(gte(schema.dailyAyat.day, fromDay), lte(schema.dailyAyat.day, toDay)))
      .orderBy(asc(schema.dailyAyat.day));
    return rows.map((row) => this.toDailyAyah(row));
  }
}

const defaults: AppSettings = { reciterId: DEFAULT_RECITER_ID, reviewFirstPosts: false };

export class DrizzleSettingsRepository implements SettingsRepository {
  constructor(private readonly db: Database) {}

  async get(): Promise<AppSettings> {
    const rows = await this.db.select().from(schema.appSettings);
    const stored = Object.fromEntries(rows.map((row) => [row.key, row.value]));
    return {
      reciterId: typeof stored.reciterId === "string" ? stored.reciterId : defaults.reciterId,
      reviewFirstPosts: typeof stored.reviewFirstPosts === "boolean" ? stored.reviewFirstPosts : defaults.reviewFirstPosts,
    };
  }

  async set(patch: Partial<AppSettings>): Promise<AppSettings> {
    const entries = Object.entries(patch).filter(([, value]) => value !== undefined);
    for (const [key, value] of entries) {
      await this.db
        .insert(schema.appSettings)
        .values({ key, value, updatedAt: new Date() })
        .onConflictDoUpdate({ target: schema.appSettings.key, set: { value, updatedAt: new Date() } });
    }
    return this.get();
  }
}

export class DrizzleTrailRepository implements TrailRepository {
  constructor(private readonly db: Database) {}

  async add(entry: NewTrailEntry): Promise<void> {
    await this.db.insert(schema.trail).values(entry);
  }

  async list(limit: number): Promise<TrailEntry[]> {
    const rows = await this.db.select().from(schema.trail).orderBy(desc(schema.trail.createdAt)).limit(limit);
    return rows.map((row) => ({ ...row, kind: row.kind }));
  }
}
