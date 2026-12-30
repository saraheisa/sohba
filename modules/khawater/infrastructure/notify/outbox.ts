import type { Redis } from "@upstash/redis";

/** A notification waiting to go out on the next tick. */
export interface KhateraJob {
  type: "khatera";
  shortId: string;
  name: string;
  label: string;
  at: string;
  /** The author's own push device: it is left out of this job's audience. */
  skipDevice?: string;
}

export interface Outbox {
  push(job: KhateraJob): Promise<void>;
  /** Removes and returns up to `max` jobs, oldest first. */
  take(max: number): Promise<KhateraJob[]>;
  /** Puts jobs back at the front, e.g. when sending failed before anything went out. */
  restore(jobs: KhateraJob[]): Promise<void>;
}

export class RedisOutbox implements Outbox {
  constructor(
    private readonly redis: Redis,
    private readonly key: string,
  ) {}

  async push(job: KhateraJob) {
    await this.redis.rpush(this.key, JSON.stringify(job));
  }

  async take(max: number) {
    const raw = await this.redis.lpop<unknown[]>(this.key, max);
    const items = Array.isArray(raw) ? raw : raw ? [raw] : [];
    return items.flatMap((item) => {
      try {
        const job = (typeof item === "string" ? JSON.parse(item) : item) as KhateraJob;
        return job?.type === "khatera" ? [job] : [];
      } catch {
        return [];
      }
    });
  }

  async restore(jobs: KhateraJob[]) {
    if (jobs.length === 0) return;
    await this.redis.lpush(this.key, ...jobs.reverse().map((job) => JSON.stringify(job)));
  }
}

export class MemoryOutbox implements Outbox {
  private jobs: KhateraJob[] = [];

  async push(job: KhateraJob) {
    this.jobs.push(job);
  }

  async take(max: number) {
    return this.jobs.splice(0, max);
  }

  async restore(jobs: KhateraJob[]) {
    this.jobs.unshift(...jobs);
  }
}
