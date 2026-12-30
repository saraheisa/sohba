import { Ratelimit } from "@upstash/ratelimit";
import type { Redis } from "@upstash/redis";
import { rateLimit } from "@/lib/http";
import type { RateLimiter, RateLimitRule } from "../../application/ports/services";

/** Sliding window in Upstash Redis: shared by every server instance. */
export class UpstashRateLimiter implements RateLimiter {
  private readonly limiters = new Map<string, Ratelimit>();

  constructor(
    private readonly redis: Redis,
    private readonly prefix: string,
  ) {}

  private limiterFor(rule: RateLimitRule): Ratelimit {
    const id = `${rule.limit}/${rule.windowSeconds}`;
    let limiter = this.limiters.get(id);
    if (!limiter) {
      limiter = new Ratelimit({
        redis: this.redis,
        limiter: Ratelimit.slidingWindow(rule.limit, `${rule.windowSeconds} s`),
        prefix: `${this.prefix}rl`,
        // Keeps a per-process copy of blocked keys, so a tapping storm stays off Redis.
        ephemeralCache: new Map(),
      });
      this.limiters.set(id, limiter);
    }
    return limiter;
  }

  async hit(key: string, rule: RateLimitRule) {
    const result = await this.limiterFor(rule).limit(key);
    return { ok: result.success, retryAfter: Math.max(0, Math.ceil((result.reset - Date.now()) / 1000)) };
  }
}

/** Per-process window, for local development and tests. */
export class MemoryRateLimiter implements RateLimiter {
  async hit(key: string, rule: RateLimitRule) {
    const wait = rateLimit(`khawater:${key}`, rule.limit, rule.windowSeconds * 1000);
    return { ok: wait === 0, retryAfter: wait };
  }
}
