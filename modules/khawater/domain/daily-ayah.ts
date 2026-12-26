import type { AyahRange } from "./ayah-range";
import { DomainError } from "./errors";

/** Today's ayah, as set in /lantern for one Cairo calendar day. */
export interface DailyAyah {
  /** YYYY-MM-DD on the Cairo calendar. */
  day: string;
  range: AyahRange;
  reciterId: string;
  /** Send everyone a push at 8:00 Cairo that day. */
  notify: boolean;
  updatedAt: Date;
}

export const DAILY_AYAH_MAX = 10;

const dayPattern = /^\d{4}-\d{2}-\d{2}$/;

export function validateDay(day: string): string {
  if (!dayPattern.test(day)) throw new DomainError("invalid-day");
  const date = new Date(`${day}T12:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== day) throw new DomainError("invalid-day");
  return day;
}

const cairoDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Cairo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The Cairo calendar day of an instant, as YYYY-MM-DD (en-CA formats it that way). */
export function cairoDayOf(instant: Date): string {
  return cairoDay.format(instant);
}

export function addDays(day: string, days: number): string {
  const date = new Date(`${validateDay(day)}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const cairoHour = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", hourCycle: "h23" });

export function cairoHourOf(instant: Date): number {
  return Number(cairoHour.format(instant));
}

/** The instant Cairo's day starts. Cairo is UTC+2, or UTC+3 in summer time. */
export function cairoMidnight(day: string): Date {
  const winter = new Date(`${validateDay(day)}T00:00:00+02:00`);
  return cairoHourOf(winter) === 0 ? winter : new Date(`${day}T00:00:00+03:00`);
}
