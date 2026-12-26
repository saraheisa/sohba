import { randomBytes, randomUUID } from "node:crypto";
import { Redis } from "@upstash/redis";
import type { KhawaterDeps } from "./application/deps";
import type { QuranGateway, RateLimiter } from "./application/ports/services";
import { type KhawaterConfig, khawaterEnabled, readConfig } from "./config";
import { type KeyValueCache, LayeredCache, MemoryCache } from "./infrastructure/cache/key-value-cache";
import { database } from "./infrastructure/db/client";
import {
  DrizzleAuthorRepository,
  DrizzleDailyAyahRepository,
  DrizzleKhateraRepository,
  DrizzleSettingsRepository,
  DrizzleTrailRepository,
} from "./infrastructure/db/drizzle-repositories";
import { LanternEventLog } from "./infrastructure/event-log";
import { NoHumanCheck, TurnstileCheck } from "./infrastructure/human-check/turnstile";
import { GuestCookieIdentity } from "./infrastructure/identity/guest-cookie-identity";
import { MemoryKhawaterStore } from "./infrastructure/memory/memory-store";
import { MemoryOutbox, type Outbox, RedisOutbox } from "./infrastructure/notify/outbox";
import { PushNotifier, runNotificationJobs } from "./infrastructure/notify/push-notifier";
import { AlQuranCloudGateway } from "./infrastructure/quran/alquran-cloud-gateway";
import { QuranFoundationGateway } from "./infrastructure/quran/quran-foundation-gateway";
import { CachedQuranGateway, FallbackQuranGateway } from "./infrastructure/quran/resilient-gateway";
import { MemoryRateLimiter, UpstashRateLimiter } from "./infrastructure/rate-limit/rate-limiters";

/**
 * Composition root: the only place that knows which adapter backs which port.
 * Long-lived pieces (database pool, Quran token, caches) are built once per process;
 * the identity is built per request because it reads that request's cookie.
 */
interface Shared {
  config: KhawaterConfig;
  repositories: Pick<KhawaterDeps, "khawater" | "authors" | "dailyAyat" | "settings" | "trail">;
  quran: QuranGateway;
  limiter: RateLimiter;
  outbox: Outbox;
}

const holder = globalThis as { sohbaKhawater?: Shared };

function buildRepositories(config: KhawaterConfig): Shared["repositories"] {
  if (config.databaseUrl) {
    const db = database(config.databaseUrl);
    return {
      khawater: new DrizzleKhateraRepository(db),
      authors: new DrizzleAuthorRepository(db),
      dailyAyat: new DrizzleDailyAyahRepository(db),
      settings: new DrizzleSettingsRepository(db),
      trail: new DrizzleTrailRepository(db),
    };
  }
  const memory = new MemoryKhawaterStore();
  return {
    khawater: memory,
    authors: memory.authorRepository,
    dailyAyat: memory.dailyAyahRepository,
    settings: memory.settingsRepository,
    trail: memory.trailRepository,
  };
}

function buildQuran(config: KhawaterConfig, cache: KeyValueCache): QuranGateway {
  const log = new LanternEventLog();
  const fallback = new AlQuranCloudGateway();
  const primary = config.quranFoundation ? new QuranFoundationGateway(config.quranFoundation) : null;
  const source = primary
    ? config.quranFallback
      ? new FallbackQuranGateway(primary, fallback, log)
      : primary
    : fallback;
  return new CachedQuranGateway(source, cache);
}

function shared(): Shared {
  if (!holder.sohbaKhawater) {
    const config = readConfig();
    const redis = config.redis ? new Redis({ url: config.redis.url, token: config.redis.token }) : null;
    const cache = redis ? new LayeredCache(redis, config.keyPrefix) : new MemoryCache();
    holder.sohbaKhawater = {
      config,
      repositories: buildRepositories(config),
      quran: buildQuran(config, cache),
      limiter: redis ? new UpstashRateLimiter(redis, config.keyPrefix) : new MemoryRateLimiter(),
      outbox: redis ? new RedisOutbox(redis, `${config.keyPrefix}outbox`) : new MemoryOutbox(),
    };
  }
  return holder.sohbaKhawater;
}

export function khawaterConfig(): KhawaterConfig {
  return shared().config;
}

export function isKhawaterEnabled(): boolean {
  return khawaterEnabled(shared().config);
}

/** The use cases' dependencies for the current request. */
export function khawaterDeps(): KhawaterDeps {
  const { config, repositories, quran, limiter, outbox } = shared();
  return {
    ...repositories,
    quran,
    limiter,
    identity: new GuestCookieIdentity(repositories.authors, config.guestCookieSecret),
    humanCheck: config.turnstile ? new TurnstileCheck(config.turnstile.secretKey) : new NoHumanCheck(),
    notifier: new PushNotifier(outbox),
    clock: { now: () => new Date() },
    ids: { uuid: randomUUID, randomBytes: (size) => new Uint8Array(randomBytes(size)) },
    log: new LanternEventLog(),
  };
}

/** Called by the every-minute tick (in-process scheduler and external cron). */
export async function runKhawaterJobs(now = new Date()) {
  if (!isKhawaterEnabled()) return [];
  const { outbox, repositories } = shared();
  return runNotificationJobs(outbox, repositories.dailyAyat, now);
}
