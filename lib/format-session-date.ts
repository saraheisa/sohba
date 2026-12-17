const hijriDate = new Intl.DateTimeFormat("ar-EG-u-ca-islamic-umalqura", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const gregorianDate = new Intl.DateTimeFormat("ar-EG", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function formatSessionDate(isoDate: string): { hijri: string; gregorian: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return { hijri: isoDate, gregorian: "" };

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return {
    hijri: hijriDate.format(date),
    gregorian: gregorianDate.format(date),
  };
}
