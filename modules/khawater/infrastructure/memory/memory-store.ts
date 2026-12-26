import { randomUUID } from "node:crypto";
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

interface StoredReport {
  khateraId: string;
  authorId: string | null;
  reason: ReportReason;
  createdAt: Date;
  resolved: boolean;
}

function spansOverlap(a: readonly AyahRange[], b: AyahRange): boolean {
  const wanted = globalSpan(b);
  return a.some((range) => {
    const span = globalSpan(range);
    return span.from <= wanted.to && wanted.from <= span.to;
  });
}

const clone = (khatera: Khatera): Khatera => ({ ...khatera, ranges: khatera.ranges.map((range) => ({ ...range })) });

/**
 * Keeps everything in this process. Used by the tests and by `npm run dev` when no
 * DATABASE_URL is set, so the feature can be tried without Supabase. Restarting empties it.
 */
export class MemoryKhawaterStore implements KhateraRepository, DailyAyahRepository {
  private khawaterById = new Map<string, Khatera>();
  private authorsById = new Map<string, Author & { deviceTokenHash: string }>();
  private lovesByKey = new Map<string, number>();
  private reports: StoredReport[] = [];
  private shares: { khateraId: string; channel: string }[] = [];
  private days = new Map<string, DailyAyah>();
  private trailEntries: TrailEntry[] = [];
  private settingsValue: AppSettings = { reciterId: DEFAULT_RECITER_ID, reviewFirstPosts: false };

  constructor(private readonly now: () => Date = () => new Date()) {}

  // ── khawater ──────────────────────────────────────────────
  async create(input: NewKhatera): Promise<Khatera> {
    if ([...this.khawaterById.values()].some((item) => item.shortId === input.shortId)) {
      throw new Error("duplicate short id");
    }
    const at = this.now();
    const khatera: Khatera = { id: randomUUID(), loveCount: 0, createdAt: at, updatedAt: at, ...input };
    this.khawaterById.set(khatera.id, clone(khatera));
    return clone(khatera);
  }

  async findById(id: string) {
    const found = this.khawaterById.get(id);
    return found ? clone(found) : null;
  }

  async findByShortId(shortId: string) {
    const found = [...this.khawaterById.values()].find((item) => item.shortId === shortId);
    return found ? clone(found) : null;
  }

  async update(id: string, patch: KhateraPatch) {
    const found = this.khawaterById.get(id);
    if (!found) return null;
    const next: Khatera = { ...found, ...patch, updatedAt: this.now() };
    this.khawaterById.set(id, next);
    return clone(next);
  }

  private published(): Khatera[] {
    return [...this.khawaterById.values()].filter((item) => item.status === "published");
  }

  async feed(query: FeedQuery): Promise<Page<Khatera>> {
    const after = query.cursor ? decodeCursor(query.cursor) : null;
    const key = (item: Khatera) => (query.sort === "loved" ? item.loveCount : item.createdAt.getTime());
    let items = this.published()
      .filter((item) => !query.on || spansOverlap(item.ranges, query.on))
      .sort((a, b) => key(b) - key(a) || b.id.localeCompare(a.id));
    if (after) {
      items = items.filter((item) => key(item) < after.value || (key(item) === after.value && item.id < after.id));
    }
    const pageItems = items.slice(0, query.limit);
    const last = pageItems[pageItems.length - 1];
    return {
      items: pageItems.map(clone),
      nextCursor: items.length > query.limit && last ? encodeCursor({ value: key(last), id: last.id }) : null,
    };
  }

  async neighbors(khatera: Khatera) {
    const ordered = this.published().sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id));
    const index = ordered.findIndex((item) => item.id === khatera.id);
    if (index < 0) return { newer: null, older: null };
    return { newer: ordered[index - 1]?.shortId ?? null, older: ordered[index + 1]?.shortId ?? null };
  }

  async onAyah(range: AyahRange, limit: number) {
    const matching = this.published()
      .filter((item) => spansOverlap(item.ranges, range))
      .sort((a, b) => b.loveCount - a.loveCount || b.createdAt.getTime() - a.createdAt.getTime());
    return { items: matching.slice(0, limit).map(clone), total: matching.length };
  }

  async countPublishedSince(since: Date) {
    return this.published().filter((item) => item.createdAt >= since).length;
  }

  async countByAuthor(authorId: string, statuses: KhateraStatus[]) {
    return [...this.khawaterById.values()].filter((item) => item.authorId === authorId && statuses.includes(item.status))
      .length;
  }

  async addLoves(khateraId: string, authorId: string, delta: number) {
    const found = this.khawaterById.get(khateraId);
    if (!found) return null;
    const key = `${khateraId}:${authorId}`;
    this.lovesByKey.set(key, (this.lovesByKey.get(key) ?? 0) + delta);
    found.loveCount += delta;
    return found.loveCount;
  }

  async lovesBy(authorId: string, khateraIds: string[]) {
    const result = new Map<string, number>();
    for (const id of khateraIds) {
      const count = this.lovesByKey.get(`${id}:${authorId}`);
      if (count) result.set(id, count);
    }
    return result;
  }

  async recordShare(khateraId: string, channel: string) {
    this.shares.push({ khateraId, channel });
  }

  async addReport(khateraId: string, authorId: string | null, reason: ReportReason) {
    this.reports.push({ khateraId, authorId, reason, createdAt: this.now(), resolved: false });
    return this.reports.filter((report) => report.khateraId === khateraId && !report.resolved).length;
  }

  async openReports(limit: number): Promise<ReportedKhatera[]> {
    const grouped = new Map<string, StoredReport[]>();
    for (const report of this.reports.filter((item) => !item.resolved)) {
      grouped.set(report.khateraId, [...(grouped.get(report.khateraId) ?? []), report]);
    }
    const items: ReportedKhatera[] = [];
    for (const [khateraId, reports] of grouped) {
      const khatera = this.khawaterById.get(khateraId);
      if (!khatera || khatera.status === "deleted") continue;
      const reasons: Partial<Record<ReportReason, number>> = {};
      for (const report of reports) reasons[report.reason] = (reasons[report.reason] ?? 0) + 1;
      items.push({
        khatera: clone(khatera),
        reasons,
        openReports: reports.length,
        lastReportAt: reports[reports.length - 1]!.createdAt,
      });
    }
    return items.sort((a, b) => b.lastReportAt.getTime() - a.lastReportAt.getTime()).slice(0, limit);
  }

  async pending(limit: number) {
    return [...this.khawaterById.values()]
      .filter((item) => item.status === "pending")
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .slice(0, limit)
      .map(clone);
  }

  async resolveReports(khateraId: string) {
    for (const report of this.reports) if (report.khateraId === khateraId) report.resolved = true;
  }

  sharesOf(khateraId: string) {
    return this.shares.filter((share) => share.khateraId === khateraId);
  }

  // ── authors ───────────────────────────────────────────────
  async createAuthor(input: NewAuthor): Promise<Author> {
    const author = { id: randomUUID(), createdAt: this.now(), ...input };
    this.authorsById.set(author.id, author);
    return { id: author.id, kind: author.kind, displayName: author.displayName, createdAt: author.createdAt };
  }

  async findAuthor(id: string): Promise<Author | null> {
    const found = this.authorsById.get(id);
    return found ? { id: found.id, kind: found.kind, displayName: found.displayName, createdAt: found.createdAt } : null;
  }

  async findByDeviceTokenHash(hash: string): Promise<Author | null> {
    const found = [...this.authorsById.values()].find((author) => author.deviceTokenHash === hash);
    return found ? this.findAuthor(found.id) : null;
  }

  async setDisplayName(id: string, name: string | null) {
    const found = this.authorsById.get(id);
    if (found) found.displayName = name;
  }

  /** Views that satisfy the author port, whose create/findById clash with the khatera ones. */
  get authorRepository(): AuthorRepository {
    return {
      create: (input) => this.createAuthor(input),
      findById: (id) => this.findAuthor(id),
      findByDeviceTokenHash: (hash) => this.findByDeviceTokenHash(hash),
      setDisplayName: (id, name) => this.setDisplayName(id, name),
    };
  }

  // ── today's ayah ──────────────────────────────────────────
  async get(day: string) {
    return this.days.get(day) ?? null;
  }

  async latestOnOrBefore(day: string) {
    const days = [...this.days.keys()].filter((key) => key <= day).sort();
    const last = days[days.length - 1];
    return last ? (this.days.get(last) ?? null) : null;
  }

  async upsert(value: Omit<DailyAyah, "updatedAt">) {
    const saved = { ...value, range: { ...value.range }, updatedAt: this.now() };
    this.days.set(value.day, saved);
    return saved;
  }

  async remove(day: string) {
    this.days.delete(day);
  }

  async between(fromDay: string, toDay: string) {
    return [...this.days.values()].filter((item) => item.day >= fromDay && item.day <= toDay).sort((a, b) => a.day.localeCompare(b.day));
  }

  // ── settings ──────────────────────────────────────────────
  async getSettings() {
    return { ...this.settingsValue };
  }

  async setSettings(patch: Partial<AppSettings>) {
    this.settingsValue = { ...this.settingsValue, ...patch };
    return { ...this.settingsValue };
  }

  // ── «السجل» ──────────────────────────────────────────────
  get trailRepository(): TrailRepository {
    return {
      add: async (entry: NewTrailEntry) => {
        this.trailEntries.unshift({ ...entry, id: randomUUID(), createdAt: this.now() });
      },
      list: async (limit: number) => this.trailEntries.slice(0, limit).map((entry) => ({ ...entry })),
    };
  }

  get settingsRepository(): SettingsRepository {
    return { get: () => this.getSettings(), set: (patch) => this.setSettings(patch) };
  }

  get dailyAyahRepository(): DailyAyahRepository {
    return {
      get: (day) => this.get(day),
      latestOnOrBefore: (day) => this.latestOnOrBefore(day),
      upsert: (value) => this.upsert(value),
      remove: (day) => this.remove(day),
      between: (from, to) => this.between(from, to),
    };
  }
}
