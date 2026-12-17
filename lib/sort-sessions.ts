import type { Session } from "@/data/majlis";

export function byDate(sessions: Session[], order: "newest" | "oldest" = "newest"): Session[] {
  const sorted = [...sessions].sort((a, b) => a.date.localeCompare(b.date));
  return order === "newest" ? sorted.reverse() : sorted;
}
