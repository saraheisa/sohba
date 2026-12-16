function readZone(locale: string, timeZoneName: "shortGeneric" | "shortOffset") {
  return new Intl.DateTimeFormat(locale, { timeZoneName })
    .formatToParts(new Date())
    .find((part) => part.type === "timeZoneName")?.value;
}

export function formatLocalTimezone(): string {
  const name = readZone("ar-EG", "shortGeneric");
  const offset = readZone("en-US", "shortOffset");
  if (name && offset) return `${name} · ${offset}`;
  return name || offset || "";
}
