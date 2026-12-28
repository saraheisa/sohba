import { formatSessionDate } from "@/lib/format-session-date";

/** Hijri first, then Gregorian, as in the sessions timeline. */
export function SeriesDate({ date }: { date: string }) {
  const { hijri, gregorian } = formatSessionDate(date);
  return (
    <time dateTime={date}>
      {hijri}
      {gregorian && ` (${gregorian})`}
    </time>
  );
}
