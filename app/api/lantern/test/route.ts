import { cookies } from "next/headers";
import { getMajlisSummary } from "@/data/majlis";
import { guardAdmin } from "@/lib/admin/session";
import { fail, json, readJson } from "@/lib/http";
import { sendToOwnDevice } from "@/lib/push/dispatch";
import { DEVICE_COOKIE, readDeviceId, resolveOwnDevice } from "@/lib/push/devices";
import { pingMessage, reminderKindLabels, testMessage } from "@/lib/push/messages";
import { nextMajlis } from "@/lib/push/reminders";
import { PushNotConfiguredError } from "@/lib/push/send";
import { loadSavedTemplates } from "@/lib/push/templates";
import { reminderKinds, type ReminderKind } from "@/lib/push/types";
import { isPushEndpoint } from "@/lib/push/validate";

/**
 * Admin test: goes to the admin's own device and nowhere else.
 * The target is the stored record matching BOTH this browser's device cookie and the
 * endpoint it reports, so there is no input that could aim it at another device or
 * at everyone. (Broadcasts are a separate route with their own confirmation.)
 */
export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const body = await readJson(request);
  if (!body || !isPushEndpoint(body.endpoint)) return fail(400, "invalid-endpoint");
  const kind = body.kind;
  const isReminder = typeof kind === "string" && (reminderKinds as readonly string[]).includes(kind);
  if (kind !== "ping" && !isReminder) return fail(400, "invalid-kind");

  const device = await resolveOwnDevice(readDeviceId((await cookies()).get(DEVICE_COOKIE)?.value), body.endpoint);
  if (!device) return fail(404, "device-not-registered");

  const majlis = (typeof body.majlis === "string" && getMajlisSummary(body.majlis)) || nextMajlis();
  const message = isReminder
    ? testMessage(majlis, kind as ReminderKind, await loadSavedTemplates(majlis.slug))
    : pingMessage();
  const label = isReminder ? `تجربة: ${majlis.title} · ${reminderKindLabels[kind as ReminderKind]}` : "تجربة: نقرة على الفانوس";

  try {
    const log = await sendToOwnDevice(device, message, label);
    return json({ ok: log.sent === 1, log });
  } catch (error) {
    if (error instanceof PushNotConfiguredError) return fail(503, "push-not-configured");
    throw error;
  }
}
