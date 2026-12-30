import { toArabicNumber } from "../domain/ayah-range";

export { toArabicNumber };

const relative = new Intl.RelativeTimeFormat("ar-EG", { numeric: "auto" });
const dayMonth = new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long", timeZone: "Africa/Cairo" });

/** «منذ ساعتين», «أمس», then a date. */
export function whenText(iso: string, now = Date.now()): string {
  const seconds = Math.round((Date.parse(iso) - now) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return "دلوقتي";
  if (abs < 3600) return relative.format(Math.round(seconds / 60), "minute");
  if (abs < 86_400) return relative.format(Math.round(seconds / 3600), "hour");
  if (abs < 7 * 86_400) return relative.format(Math.round(seconds / 86_400), "day");
  return dayMonth.format(new Date(iso));
}

export function khawaterCount(count: number): string {
  if (count === 0) return "لسه مفيش خواطر";
  if (count === 1) return "خاطرة واحدة";
  if (count === 2) return "خاطرتين";
  if (count <= 10) return `${toArabicNumber(count)} خواطر`;
  return `${toArabicNumber(count)} خاطرة`;
}

/** Ayah text length decides the card's font size and when the full-page reader is offered. */
export const LONG_AYAH_CHARS = 600;

export function ayahFontSize(length: number): number {
  if (length <= 160) return 26;
  if (length <= LONG_AYAH_CHARS) return 21;
  return 17;
}

/** The three deep tones of the card panels, picked from the id so a card keeps its tone. */
const tones = ["#3f5424", "#2e4636", "#5a3d1e"] as const;

export function toneFor(id: string): string {
  let sum = 0;
  for (const char of id) sum = (sum + char.charCodeAt(0)) % 997;
  return tones[sum % tones.length]!;
}
