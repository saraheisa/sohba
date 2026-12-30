import { rangeKey, rangesLabel } from "../../domain/ayah-range";
import { initialOf, shownName } from "../../domain/author";
import { addDays, cairoDayOf, cairoMidnight } from "../../domain/daily-ayah";
import type { KhawaterDeps } from "../deps";

export interface ActivityItem {
  id: string;
  kind: "khatera" | "daily-ayah";
  at: string;
  href: string;
  label: string;
  name: string;
  initial: string;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** The last week of the two things that notify: new khawater and today's ayah, newest first. */
export async function listRecentActivity(deps: KhawaterDeps): Promise<ActivityItem[]> {
  const now = deps.clock.now();
  const today = cairoDayOf(now);
  const [page, days] = await Promise.all([
    deps.khawater.feed({ sort: "latest", limit: 30 }),
    deps.dailyAyat.between(addDays(today, -6), today),
  ]);

  const khawater: ActivityItem[] = page.items
    .filter((item) => now.getTime() - item.createdAt.getTime() < WEEK_MS)
    .map((item) => ({
      id: `k-${item.id}`,
      kind: "khatera",
      at: item.createdAt.toISOString(),
      href: `/k/${item.shortId}`,
      label: rangesLabel(item.ranges),
      name: shownName(item.authorName),
      initial: initialOf(item.authorName),
    }));

  const ayat: ActivityItem[] = days.map((day) => {
    // Shown at 8:00 Cairo, when its notification goes out.
    const at = new Date(cairoMidnight(day.day).getTime() + 8 * 60 * 60 * 1000);
    return {
      id: `d-${day.day}`,
      kind: "daily-ayah",
      at: (at > now ? cairoMidnight(day.day) : at).toISOString(),
      href: `/khawater/new?ayah=${rangeKey(day.range)}`,
      label: rangesLabel([day.range]),
      name: "",
      initial: "",
    };
  });

  return [...khawater, ...ayat].sort((a, b) => b.at.localeCompare(a.at));
}
