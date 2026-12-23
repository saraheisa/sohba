import { vapidConfig } from "@/lib/push/config";
import { fail, json } from "@/lib/http";

export function GET() {
  const vapid = vapidConfig();
  if (!vapid) return fail(503, "push-not-configured");
  return json({ ok: true, publicKey: vapid.publicKey });
}
