import { getMajlisSummary, majlisPath } from "@/data/majlis";
import { guardAdmin } from "@/lib/admin/session";
import { fail, json, readJson } from "@/lib/http";
import { pushConfigured } from "@/lib/push/config";
import { broadcast, devicesFor } from "@/lib/push/dispatch";
import { announcementMessage, reminderKindLabels, reminderMessage } from "@/lib/push/messages";
import { pushStore } from "@/lib/push/store";
import { loadSavedTemplates } from "@/lib/push/templates";
import { reminderKinds, type ReminderKind } from "@/lib/push/types";

const clean = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/**
 * The real thing: sends to every intended recipient. The caller must echo back the
 * exact recipient count the server reports, so nothing goes out by accident or on a
 * stale number.
 */
export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  if (!pushConfigured()) return fail(503, "push-not-configured");

  const body = await readJson(request);
  if (!body) return fail(400, "invalid-body");

  const majlisSlug = clean(body.majlis, 40);
  const majlis = majlisSlug ? getMajlisSummary(majlisSlug) ?? null : null;
  if (majlisSlug && !majlis) return fail(400, "unknown-majlis");

  let message;
  let label: string;
  if (body.type === "reminder") {
    const kind = body.kind;
    if (!majlis || typeof kind !== "string" || !(reminderKinds as readonly string[]).includes(kind)) {
      return fail(400, "invalid-reminder");
    }
    const dayKey = `manual-${Date.now()}`;
    message = reminderMessage(majlis, kind as ReminderKind, dayKey, 60 * 60, await loadSavedTemplates(majlis.slug));
    label = `يدوي: ${majlis.title} · ${reminderKindLabels[kind as ReminderKind]}`;
  } else if (body.type === "announcement") {
    const title = clean(body.title, 80);
    const text = clean(body.body, 240);
    if (!title || !text) return fail(400, "empty-announcement");
    message = announcementMessage(title, text, majlis ? majlisPath(majlis.slug) : "/");
    label = `إعلان: ${title}`;
  } else {
    return fail(400, "invalid-type");
  }

  const recipients = devicesFor(await pushStore().listDevices(), majlis?.slug ?? null).length;
  if (recipients === 0) return fail(409, "no-recipients", { recipients });
  if (body.confirm !== recipients) return fail(409, "confirm-mismatch", { recipients });

  const log = await broadcast(message, majlis, label);
  return json({ ok: true, log });
}
