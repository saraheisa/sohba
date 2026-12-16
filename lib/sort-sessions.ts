import type { Session } from "@/data/majlis";

export function byNewestDate(sessions: Session[]): Session[] {
  return [...sessions].sort((a, b) => b.date.localeCompare(a.date));
}
