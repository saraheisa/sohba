export const SITE_URL = (process.env.SITE_URL ?? "https://sohba.onrender.com").replace(/\/$/, "");

export interface VapidConfig {
  publicKey: string;
  privateKey: string;
  subject: string;
}

export interface ConfigIssue {
  level: "error" | "warning";
  message: string;
}

/**
 * Apple's push service (Safari on macOS and iOS) rejects every message whose VAPID
 * subject is not a real mailto: address or https: URL. A "mailto:…@localhost"
 * subject was the reason Safari never showed anything, so we never send one.
 */
function resolveSubject(raw: string | undefined): { subject: string; replaced: boolean } {
  const value = raw?.trim() ?? "";
  try {
    const url = new URL(value);
    const host = url.protocol === "mailto:" ? url.pathname.split("@")[1] ?? "" : url.hostname;
    const usable =
      (url.protocol === "mailto:" || url.protocol === "https:") &&
      host.includes(".") &&
      !/(^|\.)localhost$/i.test(host);
    if (usable) return { subject: value, replaced: false };
  } catch {
    // fall through to the site URL
  }
  return { subject: SITE_URL, replaced: value.length > 0 };
}

export function vapidConfig(): VapidConfig | null {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim() ?? "";
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim() ?? "";
  if (!publicKey || !privateKey) return null;
  return { publicKey, privateKey, subject: resolveSubject(process.env.VAPID_SUBJECT).subject };
}

export function pushConfigured(): boolean {
  return vapidConfig() !== null;
}

export function configIssues(): ConfigIssue[] {
  const issues: ConfigIssue[] = [];
  if (!pushConfigured()) {
    issues.push({ level: "error", message: "مفاتيح VAPID مش موجودة، فمفيش أي تنبيه هيتبعت." });
  }
  if (resolveSubject(process.env.VAPID_SUBJECT).replaced) {
    issues.push({
      level: "warning",
      message: `VAPID_SUBJECT مش صالح لأبل (localhost أو مش mailto/https)، فبنستخدم ${SITE_URL} بداله. صلّحيه في الإعدادات.`,
    });
  }
  if (!process.env.NOTIFY_ADMIN_PASSWORD) {
    issues.push({ level: "warning", message: "NOTIFY_ADMIN_PASSWORD مش متحدد." });
  }
  return issues;
}
