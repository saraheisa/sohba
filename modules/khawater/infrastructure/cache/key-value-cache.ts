import type { Redis } from "@upstash/redis";

export interface KeyValueCache {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
}

/** Per-process cache with expiry and a size cap. Always sits in front of Redis to save commands. */
export class MemoryCache implements KeyValueCache {
  private readonly entries = new Map<string, { value: unknown; expiresAt: number }>();

  constructor(
    private readonly maxEntries = 2_000,
    private readonly now: () => number = Date.now,
  ) {}

  async get<T>(key: string): Promise<T | null> {
    const entry = this.entries.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= this.now()) {
      this.entries.delete(key);
      return null;
    }
    // Refresh its place so the least recently used entry goes first.
    this.entries.delete(key);
    this.entries.set(key, entry);
    return entry.value as T;
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    this.entries.delete(key);
    this.entries.set(key, { value, expiresAt: this.now() + ttlSeconds * 1000 });
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
  }
}

/** Upstash Redis behind a short memory layer (one hour), so hot ayat don't cost a command each view. */
export class LayeredCache implements KeyValueCache {
  private readonly memory = new MemoryCache();

  constructor(
    private readonly redis: Redis,
    private readonly prefix: string,
  ) {}

  async get<T>(key: string): Promise<T | null> {
    const near = await this.memory.get<T>(key);
    if (near !== null) return near;
    const far = await this.redis.get<T>(`${this.prefix}${key}`);
    if (far !== null && far !== undefined) await this.memory.set(key, far, 60 * 60);
    return far ?? null;
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    await this.memory.set(key, value, Math.min(ttlSeconds, 60 * 60));
    await this.redis.set(`${this.prefix}${key}`, value, { ex: ttlSeconds });
  }
}
