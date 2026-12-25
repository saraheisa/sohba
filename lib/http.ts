/** Small helpers shared by the route handlers. */

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function fail(status: number, error: string, extra: Record<string, unknown> = {}): Response {
  return json({ ok: false, error, ...extra }, status);
}

/** Parses a JSON body of at most `maxBytes`; returns null for anything else. */
export async function readJson(request: Request, maxBytes = 8_192): Promise<Record<string, unknown> | null> {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > maxBytes) return null;
  const text = await request.text().catch(() => "");
  if (!text || text.length > maxBytes) return null;
  try {
    const value: unknown = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * Browsers send Origin (or at least Sec-Fetch-Site) on fetch POST/DELETE. Requiring it to match our own host
 * blocks cross-site requests riding on the visitor's cookies.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  // Some browsers leave Origin off a same-origin request. Sec-Fetch-Site is set by the
  // browser itself (a page script can't fake it), so it is just as safe to trust.
  if (!origin) return request.headers.get("sec-fetch-site") === "same-origin";
  const hosts = [request.headers.get("host"), request.headers.get("x-forwarded-host")?.split(",")[0]?.trim()];
  try {
    const originHost = new URL(origin).host;
    return hosts.some((host) => Boolean(host) && host === originHost);
  } catch {
    return false;
  }
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

const buckets = new Map<string, number[]>();

/** Seconds until `key` drops below `limit` hits in the window, or 0 if it already is. Adds nothing. */
export function limitWait(key: string, limit: number, windowMs: number): number {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((at) => now - at < windowMs);
  buckets.set(key, hits);
  if (hits.length < limit) return 0;
  return Math.ceil((windowMs - (now - (hits[hits.length - limit] ?? now))) / 1000);
}

export function addHit(key: string): void {
  const hits = buckets.get(key) ?? [];
  hits.push(Date.now());
  buckets.set(key, hits);
  if (buckets.size > 5_000) buckets.clear();
}

/** Best-effort, per-process sliding window. Returns seconds to wait, or 0 (and counts the hit). */
export function rateLimit(key: string, limit: number, windowMs: number): number {
  const wait = limitWait(key, limit, windowMs);
  if (!wait) addHit(key);
  return wait;
}
