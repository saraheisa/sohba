import { guardAdmin } from "@/lib/admin/session";
import { fail, json } from "@/lib/http";
import { pushConfigured } from "@/lib/push/config";
import { dispatchDueReminders } from "@/lib/push/dispatch";

/** "Poke the scheduler": sends only reminders that are due and not yet sent. */
export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  if (!pushConfigured()) return fail(503, "push-not-configured");
  const logs = await dispatchDueReminders();
  return json({ ok: true, dispatched: logs.length, logs });
}
