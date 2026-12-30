import { z } from "zod";

/**
 * Every setting the feature reads, parsed once. Missing optional services fall back to
 * local stand-ins, so `npm run dev` works with no accounts at all.
 */
const schema = z.object({
  NODE_ENV: z.string().default("development"),
  APP_ENV: z.enum(["development", "stage", "production"]).optional(),
  DATABASE_URL: z.string().url().optional(),
  QF_CLIENT_ID: z.string().min(1).optional(),
  QF_CLIENT_SECRET: z.string().min(1).optional(),
  QF_ENV: z.enum(["production", "prelive"]).default("production"),
  QURAN_FALLBACK: z.enum(["alquran-cloud", "off"]).default("alquran-cloud"),
  TURNSTILE_SITE_KEY: z.string().min(1).optional(),
  TURNSTILE_SECRET_KEY: z.string().min(1).optional(),
  GUEST_COOKIE_SECRET: z.string().min(16).optional(),
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
  KV_REST_API_URL: z.string().url().optional(),
  KV_REST_API_TOKEN: z.string().min(1).optional(),
  PUSH_KEY_PREFIX: z.string().optional(),
});

export type KhawaterConfig = ReturnType<typeof readConfig>;

function blankToUndefined(env: NodeJS.ProcessEnv): Record<string, string | undefined> {
  return Object.fromEntries(Object.entries(env).map(([key, value]) => [key, value?.trim() ? value.trim() : undefined]));
}

/**
 * A setting with a wrong value is ignored with a warning, never fatal: a typo in an optional
 * key must not take down the home page. The feature then falls back as if it were unset.
 */
function parseLeniently(env: NodeJS.ProcessEnv): z.infer<typeof schema> {
  const raw = blankToUndefined(env);
  const kept: Record<string, string | undefined> = {};
  for (const [key, field] of Object.entries(schema.shape)) {
    const value = raw[key];
    if (value === undefined) continue;
    if ((field as z.ZodType).safeParse(value).success) kept[key] = value;
    else console.warn(`[khawater] ignoring ${key}: its value isn't valid (see .env.example)`);
  }
  return schema.parse(kept);
}

export function readConfig(env: NodeJS.ProcessEnv = process.env) {
  const value = parseLeniently(env);
  const production = value.NODE_ENV === "production";
  const redisUrl = value.UPSTASH_REDIS_REST_URL ?? value.KV_REST_API_URL;
  const redisToken = value.UPSTASH_REDIS_REST_TOKEN ?? value.KV_REST_API_TOKEN;
  return {
    production,
    appEnv: value.APP_ENV ?? (production ? "production" : "development"),
    databaseUrl: value.DATABASE_URL ?? null,
    quranFoundation:
      value.QF_CLIENT_ID && value.QF_CLIENT_SECRET
        ? { clientId: value.QF_CLIENT_ID, clientSecret: value.QF_CLIENT_SECRET, env: value.QF_ENV }
        : null,
    quranFallback: value.QURAN_FALLBACK === "alquran-cloud",
    turnstile:
      value.TURNSTILE_SITE_KEY && value.TURNSTILE_SECRET_KEY
        ? { siteKey: value.TURNSTILE_SITE_KEY, secretKey: value.TURNSTILE_SECRET_KEY }
        : null,
    guestCookieSecret: value.GUEST_COOKIE_SECRET ?? "sohba-guest-development-only",
    redis: redisUrl && redisToken ? { url: redisUrl.replace(/\/$/, ""), token: redisToken } : null,
    /** Stage keeps the push store's default prefix and production uses its own, so ours follow. */
    keyPrefix: `${value.PUSH_KEY_PREFIX ?? "sohba:push:"}kh:`,
  };
}

/** In production the feature needs a real database; memory would lose every khatera on restart. */
export function khawaterEnabled(config: KhawaterConfig): boolean {
  return Boolean(config.databaseUrl) || !config.production;
}
