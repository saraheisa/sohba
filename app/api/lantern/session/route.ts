import { cookies } from "next/headers";
import {
  ADMIN_COOKIE,
  adminConfigured,
  adminCookieOptions,
  isAdmin,
  issueSession,
  passwordMatches,
} from "@/lib/admin/session";
import { addHit, clientIp, fail, isSameOrigin, json, limitWait, readJson } from "@/lib/http";

const WINDOW = 15 * 60_000;

export async function GET() {
  return json({ ok: true, unlocked: await isAdmin(), configured: adminConfigured() });
}

/**
 * Unlock. Only wrong guesses count: five per IP, and (because forwarded IPs can be
 * faked) thirty across everyone, per 15 minutes. Both are checked before the password,
 * so a locked-out guesser learns nothing even when a guess happens to be right.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail(403, "cross-origin");
  if (!adminConfigured()) return fail(503, "admin-not-configured");

  const ipKey = `lantern-login:${clientIp(request)}`;
  const wait = Math.max(limitWait(ipKey, 5, WINDOW), limitWait("lantern-login:global", 30, WINDOW));
  if (wait) return fail(429, "slow-down", { retryAfter: wait });

  const body = await readJson(request, 1_024);
  const password = typeof body?.password === "string" ? body.password : "";
  if (!passwordMatches(password)) {
    addHit(ipKey);
    addHit("lantern-login:global");
    await new Promise((resolve) => setTimeout(resolve, 400));
    return fail(401, "wrong-password");
  }

  const session = issueSession();
  (await cookies()).set(ADMIN_COOKIE, session.value, { ...adminCookieOptions, maxAge: session.maxAge });
  return json({ ok: true, unlocked: true });
}

/** Lock again. */
export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return fail(403, "cross-origin");
  (await cookies()).delete(ADMIN_COOKIE);
  return json({ ok: true, unlocked: false });
}
