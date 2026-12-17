type DateParts = { year: number; month: number; day: number };
type RamadanCopy = { title: string; detail?: string };

const cairoDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Cairo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const hijriParts = new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura", {
  timeZone: "Africa/Cairo",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

const hijriLabel = new Intl.DateTimeFormat("ar-EG-u-ca-islamic-umalqura", {
  timeZone: "Africa/Cairo",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const digits = new Intl.NumberFormat("ar-EG");

const beforeRamadan = new Set([4, 5, 6, 7, 8]);
const afterRamadan = new Set([10, 11, 12, 1, 2, 3]);

function readParts(formatter: Intl.DateTimeFormat, date: Date): DateParts {
  const parts = formatter.formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);

  return { year: read("year"), month: read("month"), day: read("day") };
}

function cairoToday(now: number): DateParts {
  const [year = 0, month = 0, day = 0] = cairoDay.format(now).split("-").map(Number);
  return { year, month, day };
}

function atCairoDay(date: DateParts): Date {
  return new Date(Date.UTC(date.year, date.month - 1, date.day, 10));
}

function nextDay(date: DateParts): DateParts {
  const next = new Date(Date.UTC(date.year, date.month - 1, date.day + 1));
  return { year: next.getUTCFullYear(), month: next.getUTCMonth() + 1, day: next.getUTCDate() };
}

function nextRamadan(today: DateParts): DateParts {
  let cursor = today;
  for (let step = 0; step < 180; step += 1) {
    const hijri = readParts(hijriParts, atCairoDay(cursor));
    if (hijri.month === 9 && hijri.day === 1) return cursor;
    cursor = nextDay(cursor);
  }
  return today;
}

function arabicCount(
  value: number,
  forms: { one: string; two: string; few: string; many: string },
): string {
  if (value === 1) return forms.one;
  if (value === 2) return forms.two;
  const noun = value >= 3 && value <= 10 ? forms.few : forms.many;
  return `${digits.format(value)} ${noun}`;
}

function monthsAndDays(from: DateParts, to: DateParts) {
  let months = (to.year - from.year) * 12 + (to.month - from.month);
  let days = to.day - from.day;

  if (days < 0) {
    months -= 1;
    days += new Date(Date.UTC(to.year, to.month - 1, 0)).getUTCDate();
  }

  return { months, days };
}

function countdown(from: DateParts, to: DateParts): string {
  const { months, days } = monthsAndDays(from, to);
  const month = arabicCount(months, { one: "شهر", two: "شهرين", few: "أشهر", many: "شهرًا" });
  const day = arabicCount(days, { one: "يوم", two: "يومان", few: "أيام", many: "يوم" });

  if (months <= 0) return day;
  if (days === 0) return month;
  return `${month} و${day}`;
}

function ramadanPhrase(day: number): string {
  if (day <= 10) return "أوله رحمة";
  if (day <= 20) return "وسطه مغفرة";
  return "آخره عتق من النيران";
}

function bannerCopy(now: number): RamadanCopy | null {
  const today = cairoToday(now);
  const hijri = readParts(hijriParts, new Date(now));

  if (hijri.month === 9) {
    return { title: `${hijriLabel.format(now)}. ${ramadanPhrase(hijri.day)}` };
  }

  if (beforeRamadan.has(hijri.month)) {
    return {
      title: "🌙 اللهم بلغنا رمضان",
      detail: "بعد " + countdown(today, nextRamadan(today)),
    };
  }

  if (afterRamadan.has(hijri.month)) return { title: "اللهم تقبل منا رمضان" };
  return null;
}

let cacheKey = "";
let cache: RamadanCopy | null = null;

export function ramadanBanner(now = Date.now()): RamadanCopy | null {
  const key = cairoDay.format(now);
  if (key === cacheKey) return cache;
  cacheKey = key;
  cache = bannerCopy(now);
  return cache;
}
