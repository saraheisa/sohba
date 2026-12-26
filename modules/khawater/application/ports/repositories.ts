import type { AyahRange } from "../../domain/ayah-range";
import type { Author, AuthorKind } from "../../domain/author";
import type { DailyAyah } from "../../domain/daily-ayah";
import type { Khatera, KhateraStatus } from "../../domain/khatera";
import type { ReportReason } from "../../domain/report";
import type { NewTrailEntry, TrailEntry } from "../../domain/trail";

export interface NewKhatera {
  shortId: string;
  authorId: string;
  authorName: string | null;
  body: string;
  ranges: AyahRange[];
  status: KhateraStatus;
}

export interface KhateraPatch {
  body?: string;
  ranges?: AyahRange[];
  authorName?: string | null;
  status?: KhateraStatus;
}

export type FeedSort = "latest" | "loved";

export interface FeedQuery {
  sort: FeedSort;
  limit: number;
  /** Opaque cursor from the previous page. */
  cursor?: string;
  /** Only khawater on at least one of these ayat (used for «آية اليوم»). */
  on?: AyahRange;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export interface ReportedKhatera {
  khatera: Khatera;
  reasons: Partial<Record<ReportReason, number>>;
  openReports: number;
  lastReportAt: Date;
}

export interface KhateraRepository {
  create(input: NewKhatera): Promise<Khatera>;
  findById(id: string): Promise<Khatera | null>;
  findByShortId(shortId: string): Promise<Khatera | null>;
  update(id: string, patch: KhateraPatch): Promise<Khatera | null>;
  feed(query: FeedQuery): Promise<Page<Khatera>>;
  /** Published khawater whose ayat overlap the range, most loved first. */
  onAyah(range: AyahRange, limit: number): Promise<{ items: Khatera[]; total: number }>;
  countPublishedSince(since: Date): Promise<number>;
  countByAuthor(authorId: string, statuses: KhateraStatus[]): Promise<number>;
  /** Adds to her love row and the khatera's total in one go. Returns the new total, or null if missing. */
  addLoves(khateraId: string, authorId: string, delta: number): Promise<number | null>;
  /** How many times she sent «وصلتني» on each of these, for the filled heart. */
  lovesBy(authorId: string, khateraIds: string[]): Promise<Map<string, number>>;
  recordShare(khateraId: string, channel: string): Promise<void>;
  /** Saves a report and returns how many are still open on that khatera. */
  addReport(khateraId: string, authorId: string | null, reason: ReportReason): Promise<number>;
  openReports(limit: number): Promise<ReportedKhatera[]>;
  pending(limit: number): Promise<Khatera[]>;
  /** Short ids of the published khawater just newer and just older, in feed order. */
  neighbors(khatera: Khatera): Promise<{ newer: string | null; older: string | null }>;
  resolveReports(khateraId: string): Promise<void>;
}

export interface NewAuthor {
  kind: AuthorKind;
  displayName: string | null;
  deviceTokenHash: string;
}

export interface AuthorRepository {
  create(input: NewAuthor): Promise<Author>;
  findById(id: string): Promise<Author | null>;
  findByDeviceTokenHash(hash: string): Promise<Author | null>;
  setDisplayName(id: string, name: string | null): Promise<void>;
}

export interface DailyAyahRepository {
  get(day: string): Promise<DailyAyah | null>;
  /** The newest day on or before `day`, so the home card never goes blank. */
  latestOnOrBefore(day: string): Promise<DailyAyah | null>;
  upsert(value: Omit<DailyAyah, "updatedAt">): Promise<DailyAyah>;
  remove(day: string): Promise<void>;
  between(fromDay: string, toDay: string): Promise<DailyAyah[]>;
}

/** Small typed settings that /lantern changes. */
export interface AppSettings {
  reciterId: string;
  reviewFirstPosts: boolean;
}

export interface SettingsRepository {
  get(): Promise<AppSettings>;
  set(patch: Partial<AppSettings>): Promise<AppSettings>;
}

/** «السجل»: the private record of who posted and reported. */
export interface TrailRepository {
  add(entry: NewTrailEntry): Promise<void>;
  /** Newest first. */
  list(limit: number): Promise<TrailEntry[]>;
}
