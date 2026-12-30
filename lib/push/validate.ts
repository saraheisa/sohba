import { majlisCatalog } from "@/data/majlis";
import type { BrowserSubscription } from "@/lib/push/types";

/**
 * The server POSTs to whatever endpoint a browser gives it, so only accept the
 * real browser push services. Anything else would let a visitor make our server
 * send requests to arbitrary hosts.
 */
const pushHosts = [
  /^fcm\.googleapis\.com$/, // Chrome, Edge on Android, Opera, Brave
  /^(updates\.)?push\.services\.mozilla\.com$/, // Firefox
  /^[a-z0-9-]+\.push\.services\.mozilla\.com$/,
  /^web\.push\.apple\.com$/, // Safari on macOS and iOS
  /^[a-z0-9-]+\.push\.apple\.com$/,
  /^[a-z0-9-]+\.notify\.windows\.com$/, // Edge on Windows
];

const base64Url = /^[A-Za-z0-9_-]+={0,2}$/;

export function isPushEndpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 1024) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && pushHosts.some((pattern) => pattern.test(url.hostname));
  } catch {
    return false;
  }
}

export function parseBrowserSubscription(value: unknown): BrowserSubscription | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<BrowserSubscription>;
  const p256dh = candidate.keys?.p256dh;
  const auth = candidate.keys?.auth;
  if (!isPushEndpoint(candidate.endpoint)) return null;
  if (typeof p256dh !== "string" || !base64Url.test(p256dh) || p256dh.length > 200) return null;
  if (typeof auth !== "string" || !base64Url.test(auth) || auth.length > 100) return null;
  return { endpoint: candidate.endpoint, keys: { p256dh, auth } };
}

const knownSlugs = new Set(majlisCatalog.map((majlis) => majlis.slug));

export function allMajlisSlugs(): string[] {
  return majlisCatalog.map((majlis) => majlis.slug);
}

/** Returns null when the value is absent, so callers can keep the stored choice. */
export function parseMajlisChoice(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const picked = value.filter((slug): slug is string => typeof slug === "string" && knownSlugs.has(slug));
  return [...new Set(picked)];
}

/** The new-khawater switch, or null when the browser didn't send one (keep what is stored). */
export function parseKhawaterChoice(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

/** "Chrome · macOS" from a user agent, so the admin can tell devices apart without storing the raw UA. */
export function deviceLabel(userAgent: string | null): string {
  const ua = userAgent ?? "";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : "متصفح";
  const os = /iPhone|iPad|iPod/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Mac OS X|Macintosh/.test(ua)
        ? "macOS"
        : /Windows/.test(ua)
          ? "Windows"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return os ? `${browser} · ${os}` : browser;
}
