import type { AyahRange } from "../../domain/ayah-range";
import type { Author } from "../../domain/author";
import type { DailyAyah } from "../../domain/daily-ayah";
import type { Khatera } from "../../domain/khatera";
import type { Reciter } from "../../domain/reciters";
import type { Verse, VersesResult } from "../../domain/verse";

export interface VerseOptions {
  /** Ask for recitation audio by this reciter. Without it only the text comes back. */
  reciter?: Reciter;
}

/** Where ayat and recitations come from. Adapters: Quran Foundation, AlQuran Cloud, a cache around both. */
export interface QuranGateway {
  getVerses(range: AyahRange, options?: VerseOptions): Promise<VersesResult>;
  /** Word search; may return [] when the provider can't search. */
  search(text: string, limit: number): Promise<Verse[]>;
}

/** Who is using the app right now. Guest cookie today; magic link login later, behind the same port. */
export interface IdentityProvider {
  current(): Promise<Author | null>;
  /** Returns her author, creating a guest one (and its cookie) on first use. */
  ensure(): Promise<{ author: Author; created: boolean }>;
}

export interface RateLimitRule {
  limit: number;
  windowSeconds: number;
}

export interface RateLimiter {
  /** Counts one hit. `ok: false` means over the limit; wait `retryAfter` seconds. */
  hit(key: string, rule: RateLimitRule): Promise<{ ok: boolean; retryAfter: number }>;
}

/** Spam check for anonymous posting (Cloudflare Turnstile). */
export interface HumanCheck {
  enabled(): boolean;
  verify(token: string | null | undefined, ip: string): Promise<boolean>;
}

export interface Notifier {
  /** `skipDevice`: the author's own push device, which doesn't need to hear about it. */
  khateraPublished(khatera: Khatera, options?: { skipDevice?: string | null }): Promise<void>;
  dailyAyahSaved(dailyAyah: DailyAyah): Promise<void>;
}

export interface Clock {
  now(): Date;
}

export interface Ids {
  uuid(): string;
  randomBytes(size: number): Uint8Array;
}

/** Errors and fallbacks worth an admin's attention, shown in the lantern logbook. */
export interface EventLog {
  warn(event: string, detail?: Record<string, unknown>): void;
}
