import { randomUUID } from "node:crypto";
import { pushConfigured } from "@/lib/push/config";
import { wantsKhawater } from "@/lib/push/devices";
import { topicFor, sendToDevices } from "@/lib/push/send";
import { pushStore } from "@/lib/push/store";
import type { DispatchLog, PushMessage, SendReport } from "@/lib/push/types";
import { rangeKey, rangesLabel, toArabicNumber } from "../../domain/ayah-range";
import { shownName } from "../../domain/author";
import { cairoDayOf, cairoHourOf, type DailyAyah } from "../../domain/daily-ayah";
import type { Khatera } from "../../domain/khatera";
import type { DailyAyahRepository } from "../../application/ports/repositories";
import type { Notifier } from "../../application/ports/services";
import type { KhateraJob, Outbox } from "./outbox";

/** Nothing goes out between 23:00 and 07:00 Cairo; jobs wait for the morning. */
export function inQuietHours(now: Date): boolean {
  const hour = cairoHourOf(now);
  return hour >= 23 || hour < 7;
}

const MORNING_HOUR = 8;
const DAY_SECONDS = 24 * 60 * 60;

/**
 * Publishing only queues a job, so the request stays fast. The every-minute tick (the
 * in-process scheduler and the external cron) fans the queue out to every subscribed
 * device with Sohba's existing web push.
 */
export class PushNotifier implements Notifier {
  constructor(private readonly outbox: Outbox) {}

  async khateraPublished(khatera: Khatera, options?: { skipDevice?: string | null }) {
    await this.outbox.push({
      type: "khatera",
      shortId: khatera.shortId,
      name: shownName(khatera.authorName),
      label: rangesLabel(khatera.ranges),
      at: new Date().toISOString(),
      ...(options?.skipDevice ? { skipDevice: options.skipDevice } : {}),
    });
  }

  /** Today's ayah goes out at 8:00 Cairo from the tick (or on the next tick if saved later). */
  async dailyAyahSaved(_: DailyAyah) {}
}

async function logSend(label: string, report: SendReport): Promise<DispatchLog> {
  const entry: DispatchLog = {
    id: randomUUID(),
    at: new Date().toISOString(),
    source: "khawater",
    label,
    audience: "كل المشتركات",
    ...report,
  };
  await pushStore().appendLog(entry);
  return entry;
}

function khateraMessage(jobs: { shortId: string; name: string; label: string }[]): PushMessage {
  const first = jobs[0]!;
  const single = jobs.length === 1;
  return {
    payload: {
      title: "خواطر صُحبة",
      body: single ? `${first.name} · خاطرة على ${first.label}` : `${toArabicNumber(jobs.length)} خواطر جديدة`,
      url: single ? `/k/${first.shortId}` : "/khawater",
      tag: single ? `khatera-${first.shortId}` : "khawater-new",
      kind: "khatera",
      sentAt: new Date().toISOString(),
    },
    ttl: 12 * 60 * 60,
    urgency: "normal",
    topic: topicFor(single ? `khatera-${first.shortId}` : "khawater-new"),
  };
}

function dailyAyahMessage(daily: DailyAyah): PushMessage {
  return {
    payload: {
      title: "آية اليوم",
      body: rangesLabel([daily.range]),
      // Straight to writing a khatera on that ayah.
      url: `/khawater/new?ayah=${rangeKey(daily.range)}`,
      tag: `daily-ayah-${daily.day}`,
      kind: "daily-ayah",
      sentAt: new Date().toISOString(),
    },
    ttl: 12 * 60 * 60,
    urgency: "normal",
    topic: topicFor(`daily-ayah-${daily.day}`),
  };
}

/**
 * Splits one batch of jobs by audience: each device hears about every new khatera except its
 * own, so the author's device either gets a smaller message or none at all.
 */
export function khateraAudiences<D extends { id: string }>(jobs: KhateraJob[], devices: D[]) {
  const groups = new Map<string, { jobs: KhateraJob[]; devices: D[] }>();
  for (const device of devices) {
    const mine = jobs.filter((job) => job.skipDevice !== device.id);
    if (mine.length === 0) continue;
    const key = mine.map((job) => job.shortId).join(",");
    const group = groups.get(key) ?? { jobs: mine, devices: [] };
    group.devices.push(device);
    groups.set(key, group);
  }
  return [...groups.values()];
}

const runner = globalThis as { sohbaKhawaterJobs?: Promise<DispatchLog[]> };

/**
 * Sends queued khatera notifications and, once a day after 8:00 Cairo, today's ayah.
 * Safe to call from several ticks at once: the daily send is claimed in Redis, and the
 * queue hands each job to one caller.
 */
export function runNotificationJobs(outbox: Outbox, dailyAyat: DailyAyahRepository, now = new Date()): Promise<DispatchLog[]> {
  if (runner.sohbaKhawaterJobs) return runner.sohbaKhawaterJobs;
  const run = (async () => {
    if (!pushConfigured() || inQuietHours(now)) return [];
    const store = pushStore();
    const logs: DispatchLog[] = [];

    const jobs = await outbox.take(50);
    if (jobs.length > 0) {
      let devices;
      try {
        devices = await store.listDevices();
      } catch (error) {
        await outbox.restore(jobs);
        throw error;
      }
      // Only devices that kept «تنبيه بالخواطر الجديدة» on, and never the author's own.
      // Today's ayah still goes to everyone.
      for (const group of khateraAudiences(jobs, devices.filter(wantsKhawater))) {
        const report = await sendToDevices(group.devices, khateraMessage(group.jobs));
        logs.push(await logSend(group.jobs.length === 1 ? `خاطرة ${group.jobs[0]!.name}` : `${group.jobs.length} خواطر`, report));
      }
    }

    if (cairoHourOf(now) >= MORNING_HOUR) {
      const day = cairoDayOf(now);
      const daily = await dailyAyat.get(day);
      if (daily?.notify && (await store.claim(`khawater:daily-ayah:${day}`, 2 * DAY_SECONDS))) {
        const report = await sendToDevices(await store.listDevices(), dailyAyahMessage(daily));
        logs.push(await logSend(`آية اليوم · ${rangesLabel([daily.range])}`, report));
      }
    }
    return logs;
  })();
  runner.sohbaKhawaterJobs = run;
  return run.finally(() => {
    runner.sohbaKhawaterJobs = undefined;
  });
}
