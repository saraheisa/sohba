import { cookies } from "next/headers";
import { sijill } from "@/lib/admin/sijill";
import { addHit, clientIp, fail, isSameOrigin, json, limitWait, readJson } from "@/lib/http";

const WINDOW = 15 * 60_000;

/** Unlock «السجل». Same guess limits as the lantern, counted separately. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail(403, "cross-origin");
  if (!sijill.configured()) return fail(503, "sijill-not-configured");

  const ipKey = `sijill-login:${clientIp(request)}`;
  const wait = Math.max(limitWait(ipKey, 5, WINDOW), limitWait("sijill-login:global", 30, WINDOW));
  if (wait) return fail(429, "slow-down", { retryAfter: wait });

  const body = await readJson(request, 1_024);
  const password = typeof body?.password === "string" ? body.password : "";
  if (!sijill.passwordMatches(password)) {
    addHit(ipKey);
    addHit("sijill-login:global");
    await new Promise((resolve) => setTimeout(resolve, 400));
    return fail(401, "wrong-password");
  }

  const session = sijill.issueSession();
  (await cookies()).set(sijill.cookie, session.value, { ...sijill.cookieOptions, maxAge: session.maxAge });
  return json({ ok: true });
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return fail(403, "cross-origin");
  (await cookies()).delete(sijill.cookie);
  return json({ ok: true });
}
