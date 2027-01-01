import { majlisCatalog, type MajlisSummary } from "@/data/majlis";
import type { ReminderKind } from "@/lib/push/types";
import { cairoDateTime, getCairoParts } from "@/lib/schedule";

export const MORNING_TIME = { hour: 8, minute: 0 };

export interface PlannedReminder {
  /** Unique per majlis, kind and Cairo date: the de-duplication key. */
  key: string;
  kind: ReminderKind;
  majlis: MajlisSummary;
  dayKey: string;
  /** When it should go out. */
  at: Date;
  /** After this it is too late to be useful, so it is skipped rather than sent late. */
  until: Date;
  /** How long the push service keeps it for a phone that is offline or saving battery. */
  deliverUntil: Date;
  /** When the majlis starts. */
  start: Date;
}

const MINUTE = 60_000;

/** A late member can still join, so the two reminders near the start wait for her phone this long after it. */
const DELIVER_AFTER_START_MINUTES = 30;

interface CairoDate {
  year: number;
  month: number;
  day: number;
  weekday: number;
}

function cairoDate(now: Date, offsetDays: number): CairoDate {
  const parts = getCairoParts(now);
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + offsetDays));
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    weekday: date.getUTCDay(),
  };
}

function dayKeyOf(date: CairoDate): string {
  return `${date.year}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`;
}

/** All reminders for one Cairo calendar day. */
function plannedForDay(date: CairoDate): PlannedReminder[] {
  const dayKey = dayKeyOf(date);
  const plans: PlannedReminder[] = [];

  for (const majlis of majlisCatalog) {
    if (majlis.schedule.day !== null && majlis.schedule.day !== date.weekday) continue;
    const [hour = 0, minute = 0] = majlis.schedule.time.split(":").map(Number);
    const start = cairoDateTime(date.year, date.month, date.day, hour, minute);
    const morning = cairoDateTime(date.year, date.month, date.day, MORNING_TIME.hour, MORNING_TIME.minute);
    const soon = new Date(start.getTime() - 30 * MINUTE);
    const now = new Date(start.getTime() - MINUTE);
    const base = { majlis, dayKey, start };
    const deliverUntil = new Date(start.getTime() + DELIVER_AFTER_START_MINUTES * MINUTE);

    if (morning.getTime() < soon.getTime()) {
      const until = new Date(Math.min(soon.getTime(), morning.getTime() + 4 * 60 * MINUTE));
      plans.push({
        ...base,
        key: `${dayKey}:${majlis.slug}:morning`,
        kind: "morning",
        at: morning,
        until,
        deliverUntil: until,
      });
    }
    plans.push({ ...base, key: `${dayKey}:${majlis.slug}:soon`, kind: "soon", at: soon, until: new Date(start.getTime() - 10 * MINUTE), deliverUntil });
    plans.push({ ...base, key: `${dayKey}:${majlis.slug}:now`, kind: "now", at: now, until: new Date(start.getTime() + 5 * MINUTE), deliverUntil });
  }

  return plans;
}

/**
 * Reminders whose window is open right now. Windows (not exact minutes) mean a tick
 * that runs late, or a server that just woke up, still sends; the store's claim()
 * makes sure each one goes out once.
 */
export function dueReminders(now = new Date()): PlannedReminder[] {
  const time = now.getTime();
  return [-1, 0]
    .flatMap((offset) => plannedForDay(cairoDate(now, offset)))
    .filter((plan) => plan.at.getTime() <= time && time < plan.until.getTime());
}

export function upcomingReminders(now = new Date(), count = 6): PlannedReminder[] {
  const time = now.getTime();
  return [0, 1, 2, 3, 4, 5, 6, 7]
    .flatMap((offset) => plannedForDay(cairoDate(now, offset)))
    .filter((plan) => plan.until.getTime() > time)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, count);
}

/** The majlis whose start is soonest from now (used to dress up test messages). */
export function nextMajlis(now = new Date()): MajlisSummary {
  const next = upcomingReminders(now, 30).find((plan) => plan.start.getTime() > now.getTime());
  const fallback = majlisCatalog[0];
  if (!next && !fallback) throw new Error("No majlis in catalog");
  return next?.majlis ?? (fallback as MajlisSummary);
}
