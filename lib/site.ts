/**
 * The site's address, and the move from an old address to it. Browsers tie a push
 * subscription to the address it was made on, so members who have one stay on the old
 * address until they switch (components/SiteMove.tsx); everyone else is sent along.
 *
 * SITE_URL        where the site lives, e.g. https://joinsohba.com
 * OLD_SITE_HOSTS  hosts being left behind, comma separated, e.g. sohba.onrender.com
 * SITE_MOVE       off (default) | gentle | everyone
 */
const DEFAULT_SITE_URL = "https://joinsohba.com";

function siteUrlFrom(value: string | undefined): string | null {
  try {
    const url = new URL(value?.trim() ?? "");
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
  } catch {
    return null;
  }
}

export const SITE_URL = siteUrlFrom(process.env.SITE_URL) ?? DEFAULT_SITE_URL;
export const SITE_HOST = new URL(SITE_URL).host;

export type SiteMoveMode = "gentle" | "everyone";

export function oldSiteHosts(): string[] {
  return (process.env.OLD_SITE_HOSTS ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter((host) => host && host !== SITE_HOST);
}

/** How visitors on `host` should be moved, or null when they should be left alone. */
export function siteMove(host: string | null): SiteMoveMode | null {
  const mode = process.env.SITE_MOVE?.trim();
  if (mode !== "gentle" && mode !== "everyone") return null;
  // Never guess where to send people: without its own SITE_URL, stage would send them to production.
  if (!siteUrlFrom(process.env.SITE_URL)) return null;
  return host && oldSiteHosts().includes(host.toLowerCase()) ? mode : null;
}

/** `path` on the new address. Anything that would lead to another site becomes its home page. */
export function onNewSite(path: string): URL {
  try {
    const url = new URL(path, SITE_URL);
    if (url.origin === SITE_URL) return url;
  } catch {
    // fall through to the home page
  }
  return new URL("/", SITE_URL);
}
