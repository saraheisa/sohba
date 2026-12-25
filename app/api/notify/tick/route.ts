import { timingSafeEqual } from "node:crypto";
import { dispatchDueReminders } from "@/lib/push/dispatch";
import { pushConfigured } from "@/lib/push/config";
import { fail, json } from "@/lib/http";
import { runKhawaterJobs } from "@/modules/khawater/container";

/**
 * For an external cron (every minute). It both keeps a sleepy host awake and runs the
 * same idempotent check as the in-process ticker, so running both is safe.
 *
 * Preferred:  Authorization: Bearer $CRON_SECRET
 * Fallback for cron services without custom headers:  ?key=$CRON_SECRET
 * (A URL can end up in logs, but the worst a leaked key allows is running this check,
 * which only sends reminders that are already due, once.)
 */
function same(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET ?? "";
  if (secret.length < 12) return false;
  const header = request.headers.get("authorization");
  if (header) return same(header, `Bearer ${secret}`);
  return same(new URL(request.url).searchParams.get("key") ?? "", secret);
}

async function handle(request: Request) {
  if (!authorized(request)) return fail(401, "unauthorized");
  if (!pushConfigured()) return fail(503, "push-not-configured");
  const [reminders, khawater] = await Promise.all([
    dispatchDueReminders(),
    runKhawaterJobs().catch((error: unknown) => {
      console.error("[khawater] notification jobs failed", error);
      return [];
    }),
  ]);
  const logs = [...reminders, ...khawater];
  return json({ ok: true, dispatched: logs.map(({ label, sent, failed, removed }) => ({ label, sent, failed, removed })) });
}

export const GET = handle;
export const POST = handle;
