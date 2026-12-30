import { DomainError } from "./errors";
import { getSurah, globalAyahNumber, isValidAyah } from "./surahs";

/** One contiguous run of ayat inside one surah, e.g. Ash-Sharh 5–6. */
export interface AyahRange {
  surah: number;
  from: number;
  to: number;
}

export const MAX_AYAT_PER_KHATERA = 40;
export const MAX_RANGES_PER_KHATERA = 5;

export function ayahCount(range: AyahRange): number {
  return range.to - range.from + 1;
}

export function validateRange(range: AyahRange): AyahRange {
  const { surah, from, to } = range;
  if (!isValidAyah(surah, from) || !isValidAyah(surah, to) || to < from) {
    throw new DomainError("invalid-range", { surah, from, to });
  }
  return { surah, from, to };
}

/**
 * Sorts, merges touching or overlapping runs, and checks the limits. Picking 5, 6 and 7 one
 * by one gives the same result as picking 5–7.
 */
export function normalizeRanges(ranges: readonly AyahRange[]): AyahRange[] {
  if (ranges.length === 0) throw new DomainError("invalid-range");
  const sorted = ranges
    .map(validateRange)
    .sort((a, b) => a.surah - b.surah || a.from - b.from);

  const merged: AyahRange[] = [];
  for (const range of sorted) {
    const last = merged[merged.length - 1];
    if (last && last.surah === range.surah && range.from <= last.to + 1) {
      last.to = Math.max(last.to, range.to);
    } else {
      merged.push({ ...range });
    }
  }

  if (merged.length > MAX_RANGES_PER_KHATERA) throw new DomainError("too-many-ranges", { max: MAX_RANGES_PER_KHATERA });
  const total = merged.reduce((sum, range) => sum + ayahCount(range), 0);
  if (total > MAX_AYAT_PER_KHATERA) throw new DomainError("too-many-ayat", { max: MAX_AYAT_PER_KHATERA, total });
  return merged;
}

/** Turns picked ayah numbers of one surah (in any order) into ranges: [5, 6, 8] → 5–6, 8. */
export function rangesFromAyat(surah: number, ayat: readonly number[]): AyahRange[] {
  const sorted = [...new Set(ayat)].sort((a, b) => a - b);
  const ranges: AyahRange[] = [];
  for (const ayah of sorted) {
    const last = ranges[ranges.length - 1];
    if (last && ayah === last.to + 1) last.to = ayah;
    else ranges.push({ surah, from: ayah, to: ayah });
  }
  return ranges;
}

export function globalSpan(range: AyahRange): { from: number; to: number } {
  return { from: globalAyahNumber(range.surah, range.from), to: globalAyahNumber(range.surah, range.to) };
}

export function overlaps(a: AyahRange, b: AyahRange): boolean {
  return a.surah === b.surah && a.from <= b.to && b.from <= a.to;
}

export function verseKey(surah: number, ayah: number): string {
  return `${surah}:${ayah}`;
}

/** "2:255" or "2:255-257" → a validated range. */
export function parseRangeKey(key: string): AyahRange | null {
  const match = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/.exec(key.trim());
  if (!match) return null;
  const range = { surah: Number(match[1]), from: Number(match[2]), to: Number(match[3] ?? match[2]) };
  try {
    return validateRange(range);
  } catch {
    return null;
  }
}

export function rangeKey(range: AyahRange): string {
  return range.from === range.to ? `${range.surah}:${range.from}` : `${range.surah}:${range.from}-${range.to}`;
}

const arabicDigits = (value: number | string) => String(value).replace(/[0-9]/g, (digit) => "٠١٢٣٤٥٦٧٨٩"[Number(digit)]!);

export function toArabicNumber(value: number): string {
  return arabicDigits(value.toLocaleString("en-US").replace(/,/g, "٬"));
}

/** «الشرح · ٥–٦», the label used on cards. */
export function rangeLabel(range: AyahRange): string {
  const name = getSurah(range.surah)?.name ?? "";
  const ayat = range.from === range.to ? arabicDigits(range.from) : `${arabicDigits(range.from)}–${arabicDigits(range.to)}`;
  return `${name} · ${ayat}`;
}

export function rangesLabel(ranges: readonly AyahRange[]): string {
  if (ranges.length === 0) return "";
  const first = ranges[0]!;
  if (ranges.every((range) => range.surah === first.surah)) {
    const parts = ranges.map((range) =>
      range.from === range.to ? arabicDigits(range.from) : `${arabicDigits(range.from)}–${arabicDigits(range.to)}`,
    );
    return `${getSurah(first.surah)?.name ?? ""} · ${parts.join("، ")}`;
  }
  return ranges.map(rangeLabel).join(" + ");
}
