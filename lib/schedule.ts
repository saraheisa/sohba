export interface Schedule {
  day: number | null;
  time: string;
}

export interface DateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

const cairoFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "Africa/Cairo",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  hourCycle: "h23",
});

export function getCairoParts(date: Date): DateParts {
  const parts = cairoFormatter.formatToParts(date);
  const readPart = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);

  return {
    year: readPart("year"),
    month: readPart("month"),
    day: readPart("day"),
    hour: readPart("hour"),
    minute: readPart("minute"),
  };
}

function getCairoOffset(timestamp: number): number {
  const parts = getCairoParts(new Date(timestamp));
  const localAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
  );

  return localAsUtc - Math.floor(timestamp / 60_000) * 60_000;
}

export function cairoDateTime(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
): Date {
  const eventAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const firstEstimate = eventAsUtc - getCairoOffset(eventAsUtc);
  return new Date(eventAsUtc - getCairoOffset(firstEstimate));
}

function getScheduledInstant(schedule: Schedule, now = new Date()): Date {
  const cairoNow = getCairoParts(now);
  const currentDay = new Date(
    Date.UTC(cairoNow.year, cairoNow.month - 1, cairoNow.day),
  ).getUTCDay();
  const daysUntilEvent =
    schedule.day === null ? 0 : (schedule.day - currentDay + 7) % 7;
  const [hour, minute] = schedule.time.split(":").map(Number);
  return cairoDateTime(cairoNow.year, cairoNow.month, cairoNow.day + daysUntilEvent, hour, minute);
}

const cairoClock = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  hour: "numeric",
  minute: "2-digit",
});

const cairoWeekday = new Intl.DateTimeFormat("ar-EG", { weekday: "long" });

export function formatCairoClock(schedule: Schedule): string {
  const [hour = 0, minute = 0] = schedule.time.split(":").map(Number);
  const clock = cairoClock.format(new Date(2000, 0, 1, hour, minute));
  return `${clock}`;
}

export function formatCairoSchedule(schedule: Schedule): string {
  const clock = formatCairoClock(schedule);
  if (schedule.day === null) return clock;

  const sunday = new Date(2000, 0, 2);
  sunday.setDate(sunday.getDate() + schedule.day);
  return `${cairoWeekday.format(sunday)} · ${clock}`;
}

export function isScheduledToday(schedule: Schedule, now = new Date()): boolean {
  if (schedule.day === null) return false;

  const cairoNow = getCairoParts(now);
  const cairoWeekday = new Date(
    Date.UTC(cairoNow.year, cairoNow.month - 1, cairoNow.day),
  ).getUTCDay();

  return cairoWeekday === schedule.day;
}

export function formatLocalTime(schedule: Schedule): string {
  const event = getScheduledInstant(schedule);
  const weekday = schedule.day !== null && event.getDay() !== schedule.day;

  return new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
    weekday: weekday ? "long" : undefined,
    hour: "numeric",
    minute: "2-digit",
  }).format(event);
}
