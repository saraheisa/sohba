import path from "node:path";
import { FileStore } from "@/lib/push/store/file";
import { RedisStore } from "@/lib/push/store/redis";
import type { PushStore } from "@/lib/push/store/types";

export type { PushStore, StoreKind } from "@/lib/push/store/types";

const holder = globalThis as { sohbaPushStore?: PushStore };

function redisSettings(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

/** Lets two deployments (stage and production) share one database without mixing subscribers or claims. */
function keyPrefix(): string {
  return process.env.PUSH_KEY_PREFIX?.trim() || "sohba:push:";
}

export function pushStore(): PushStore {
  if (!holder.sohbaPushStore) {
    const redis = redisSettings();
    holder.sohbaPushStore = redis
      ? new RedisStore(redis.url, redis.token, keyPrefix())
      : new FileStore(process.env.PUSH_DATA_DIR ?? path.join(process.cwd(), ".data"));
  }
  return holder.sohbaPushStore;
}

/** True when subscriptions would live on a disk that may be wiped on the next deploy. */
export function storeMayBeEphemeral(): boolean {
  return process.env.NODE_ENV === "production" && !redisSettings() && !process.env.PUSH_DATA_DIR;
}
