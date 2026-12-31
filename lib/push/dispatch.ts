import { randomUUID } from "node:crypto";
import type { MajlisSummary } from "@/data/majlis";
import { pushConfigured } from "@/lib/push/config";
import { reminderMessage, reminderKindLabels } from "@/lib/push/messages";
import { dueReminders } from "@/lib/push/reminders";
import { sendToDevices } from "@/lib/push/send";
import { pushStore } from "@/lib/push/store";
import { loadSavedTemplates } from "@/lib/push/templates";
import type { DeviceRecord, DispatchLog, DispatchSource, PushMessage, SavedTemplates, SendReport } from "@/lib/push/types";

const CLAIM_TTL_SECONDS = 3 * 24 * 60 * 60;
export const LAST_TICK_META = "lastTick";

async function record(source: DispatchSource, label: string, audience: string, report: SendReport): Promise<DispatchLog> {
  const entry: DispatchLog = { id: randomUUID(), at: new Date().toISOString(), source, label, audience, ...report };
  await pushStore().appendLog(entry);
  return entry;
}

export function devicesFor(devices: DeviceRecord[], majlisSlug: string | null): DeviceRecord[] {
  return majlisSlug ? devices.filter((device) => device.majlis.includes(majlisSlug)) : devices;
}

const runner = globalThis as { sohbaDispatchRunning?: Promise<DispatchLog[]>; sohbaLastTickWrite?: number };

/** The heartbeat is only for the admin's "scheduler awake?" tile: once a minute is plenty, and it saves Redis commands. */
const HEARTBEAT_EVERY_MS = 55_000;

/**
 * Sends every reminder whose window is open and that nobody has sent yet.
 * Safe to call as often as you like, from the in-process ticker and an external cron
 * at the same time.
 */
export function dispatchDueReminders(now = new Date()): Promise<DispatchLog[]> {
  if (runner.sohbaDispatchRunning) return runner.sohbaDispatchRunning;
  const run = (async () => {
    const store = pushStore();
    if (Date.now() - (runner.sohbaLastTickWrite ?? 0) >= HEARTBEAT_EVERY_MS) {
      runner.sohbaLastTickWrite = Date.now();
      await store.setMeta(LAST_TICK_META, now.toISOString());
    }
    if (!pushConfigured()) return [];

    const logs: DispatchLog[] = [];
    for (const plan of dueReminders(now)) {
      if (!(await store.claim(plan.key, CLAIM_TTL_SECONDS))) continue;
      const label = `${plan.majlis.title} · ${reminderKindLabels[plan.kind]}`;
      let recipients: DeviceRecord[];
      let saved: SavedTemplates;
      try {
        const [devices, templates] = await Promise.all([store.listDevices(), loadSavedTemplates(plan.majlis.slug)]);
        recipients = devicesFor(devices, plan.majlis.slug);
        saved = templates;
      } catch (error) {
        // Nothing was sent yet, so let the next tick try again.
        await store.release(plan.key).catch(() => undefined);
        console.error(`[push] could not load devices or text for ${plan.key}`, error);
        continue;
      }
      const ttl = Math.round((plan.deliverUntil.getTime() - now.getTime()) / 1000);
      const report = await sendToDevices(recipients, reminderMessage(plan.majlis, plan.kind, plan.dayKey, ttl, saved)).catch(
        (error: unknown): SendReport => ({
          sent: 0,
          failed: recipients.length,
          removed: 0,
          errors: [error instanceof Error ? error.message : String(error)],
        }),
      );
      logs.push(await record("scheduler", label, `مشتركات ${plan.majlis.title}`, report));
    }
    return logs;
  })();
  runner.sohbaDispatchRunning = run;
  return run.finally(() => {
    runner.sohbaDispatchRunning = undefined;
  });
}

/** A real message to every intended recipient. Only the admin broadcast route calls this. */
export async function broadcast(
  message: PushMessage,
  majlis: MajlisSummary | null,
  label: string,
): Promise<DispatchLog> {
  const recipients = devicesFor(await pushStore().listDevices(), majlis?.slug ?? null);
  const report = await sendToDevices(recipients, message);
  return record("broadcast", label, majlis ? `مشتركات ${majlis.title}` : "كل المشتركات", report);
}

/** Exactly one device. There is deliberately no way to pass a list here. */
export async function sendToOwnDevice(device: DeviceRecord, message: PushMessage, label: string): Promise<DispatchLog> {
  const report = await sendToDevices([device], message);
  return record("device-test", label, device.label, report);
}
