import type { AyahRange } from "../../domain/ayah-range";
import { DomainError } from "../../domain/errors";
import type { Verse, VersesResult } from "../../domain/verse";
import type { EventLog, QuranGateway, VerseOptions } from "../../application/ports/services";
import type { KeyValueCache } from "../cache/key-value-cache";

/** Tries the primary provider; on error or after `timeoutMs`, serves the fallback and logs it. */
export class FallbackQuranGateway implements QuranGateway {
  constructor(
    private readonly primary: QuranGateway,
    private readonly fallback: QuranGateway,
    private readonly log: EventLog,
    private readonly timeoutMs = 2_000,
  ) {}

  private async race<T>(work: Promise<T>): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("timeout")), this.timeoutMs);
    });
    try {
      return await Promise.race([work, timeout]);
    } finally {
      clearTimeout(timer);
    }
  }

  async getVerses(range: AyahRange, options?: VerseOptions): Promise<VersesResult> {
    try {
      return await this.race(this.primary.getVerses(range, options));
    } catch (error) {
      this.log.warn("quran-fallback", { range, reason: error instanceof Error ? error.message : String(error) });
      try {
        return await this.fallback.getVerses(range, options);
      } catch (fallbackError) {
        this.log.warn("quran-unavailable", { reason: fallbackError instanceof Error ? fallbackError.message : String(fallbackError) });
        throw new DomainError("quran-unavailable");
      }
    }
  }

  async search(text: string, limit: number): Promise<Verse[]> {
    const primary = await this.race(this.primary.search(text, limit)).catch(() => []);
    if (primary.length > 0) return primary;
    return this.fallback.search(text, limit).catch(() => []);
  }
}

/** Six days: inside the one-week limit in Quran Foundation's terms. */
export const QURAN_CACHE_SECONDS = 6 * 24 * 60 * 60;

/** Caches verses by range and reciter. Traffic to providers grows with distinct ayat, not with readers. */
export class CachedQuranGateway implements QuranGateway {
  constructor(
    private readonly inner: QuranGateway,
    private readonly cache: KeyValueCache,
  ) {}

  async getVerses(range: AyahRange, options: VerseOptions = {}): Promise<VersesResult> {
    const key = `verses:${range.surah}:${range.from}-${range.to}:${options.reciter?.id ?? "text"}`;
    const cached = await this.cache.get<VersesResult>(key).catch(() => null);
    if (cached) return cached;
    const fresh = await this.inner.getVerses(range, options);
    await this.cache.set(key, fresh, QURAN_CACHE_SECONDS).catch(() => undefined);
    return fresh;
  }

  async search(text: string, limit: number): Promise<Verse[]> {
    const key = `search:${text.trim().slice(0, 40)}:${limit}`;
    const cached = await this.cache.get<Verse[]>(key).catch(() => null);
    if (cached) return cached;
    const fresh = await this.inner.search(text, limit);
    if (fresh.length > 0) await this.cache.set(key, fresh, QURAN_CACHE_SECONDS).catch(() => undefined);
    return fresh;
  }
}
