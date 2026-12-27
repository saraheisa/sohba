import type { KhawaterDeps } from "../application/deps";
import type { HumanCheck, IdentityProvider, Notifier, QuranGateway, RateLimiter } from "../application/ports/services";
import type { AyahRange } from "../domain/ayah-range";
import type { Author } from "../domain/author";
import type { DailyAyah } from "../domain/daily-ayah";
import type { Khatera } from "../domain/khatera";
import type { VersesResult } from "../domain/verse";
import { MemoryKhawaterStore } from "../infrastructure/memory/memory-store";

/** A device that can be switched in tests: `identity.as(author)` or `identity.as(null)`. */
export class FakeIdentity implements IdentityProvider {
  current_: Author | null = null;
  created = 0;

  constructor(private readonly store: MemoryKhawaterStore) {}

  as(author: Author | null) {
    this.current_ = author;
  }

  async current() {
    return this.current_;
  }

  async ensure() {
    if (this.current_) return { author: this.current_, created: false };
    this.created += 1;
    this.current_ = await this.store.authorRepository.create({
      kind: "guest",
      displayName: null,
      deviceTokenHash: `device-${this.created}-${Math.random()}`,
    });
    return { author: this.current_, created: true };
  }
}

export class FakeQuran implements QuranGateway {
  calls: AyahRange[] = [];
  fail = false;

  async getVerses(range: AyahRange): Promise<VersesResult> {
    this.calls.push(range);
    if (this.fail) throw new Error("down");
    const verses = [];
    for (let ayah = range.from; ayah <= range.to; ayah += 1) {
      verses.push({
        key: `${range.surah}:${ayah}`,
        surah: range.surah,
        ayah,
        text: `آية ${range.surah}:${ayah}`,
        audio: { url: `https://audio.test/${range.surah}/${ayah}.mp3`, segments: [] },
      });
    }
    return { verses, provider: "quran-foundation" };
  }

  async search() {
    return [];
  }
}

export class CountingLimiter implements RateLimiter {
  hits = new Map<string, number>();
  blocked = new Set<string>();

  async hit(key: string, rule: { limit: number }) {
    const count = (this.hits.get(key) ?? 0) + 1;
    this.hits.set(key, count);
    const ok = !this.blocked.has(key) && count <= rule.limit;
    return { ok, retryAfter: ok ? 0 : 30 };
  }
}

export class RecordingNotifier implements Notifier {
  published: Khatera[] = [];
  skipped: (string | null | undefined)[] = [];
  daily: DailyAyah[] = [];

  async khateraPublished(khatera: Khatera, options?: { skipDevice?: string | null }) {
    this.published.push(khatera);
    this.skipped.push(options?.skipDevice);
  }

  async dailyAyahSaved(value: DailyAyah) {
    this.daily.push(value);
  }
}

export class FakeHumanCheck implements HumanCheck {
  on = false;
  accepted = "good-token";

  enabled() {
    return this.on;
  }

  async verify(token: string | null | undefined) {
    return token === this.accepted;
  }
}

export function makeDeps(now = new Date("2026-12-25T10:00:00Z")) {
  let clock = now;
  const store = new MemoryKhawaterStore(() => clock);
  const identity = new FakeIdentity(store);
  const quran = new FakeQuran();
  const limiter = new CountingLimiter();
  const notifier = new RecordingNotifier();
  const humanCheck = new FakeHumanCheck();
  const warnings: string[] = [];
  let bytes = 0;

  const deps: KhawaterDeps = {
    khawater: store,
    authors: store.authorRepository,
    dailyAyat: store.dailyAyahRepository,
    settings: store.settingsRepository,
    trail: store.trailRepository,
    quran,
    identity,
    limiter,
    humanCheck,
    notifier,
    clock: { now: () => clock },
    ids: {
      uuid: () => crypto.randomUUID(),
      randomBytes: (size) => Uint8Array.from({ length: size }, (_, index) => (bytes++ * 7 + index * 13) % 256),
    },
    log: { warn: (event) => warnings.push(event) },
  };

  return {
    deps,
    store,
    identity,
    quran,
    limiter,
    notifier,
    humanCheck,
    warnings,
    setNow: (value: Date) => {
      clock = value;
    },
  };
}

export const sharh = { surah: 94, from: 5, to: 6 };
export const BODY = "«مع» مش «بعد». اليسر ماشي جنب العسر من أول لحظة.";
