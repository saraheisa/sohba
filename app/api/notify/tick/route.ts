import { timingSafeEqual } from "node:crypto";
import { dispatchDueReminders } from "@/lib/push/dispatch";
import { pushConfigured } from "@/lib/push/config";
import { fail, json } from "@/lib/http";

/**
 * For an external cron (every minute). It both keeps a sleepy host awake and runs the
 * same idempotent check as the in-process ticker, so running both is safe.
 * Send: Authorization: Bearer $CRON_SECRET
 */
function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET ?? "";
  if (secret.length < 12) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function handle(request: Request) {
  if (!authorized(request)) return fail(401, "unauthorized");
  if (!pushConfigured()) return fail(503, "push-not-configured");
  const logs = await dispatchDueReminders();
  return json({ ok: true, dispatched: logs.map(({ label, sent, failed, removed }) => ({ label, sent, failed, removed })) });
}

export const GET = handle;
export const POST = handle;
