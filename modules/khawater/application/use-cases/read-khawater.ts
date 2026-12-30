import type { AyahRange } from "../../domain/ayah-range";
import { cairoDayOf, cairoMidnight } from "../../domain/daily-ayah";
import { isShortId, isVisible } from "../../domain/khatera";
import { reciterOrDefault } from "../../domain/reciters";
import type { FeedSort } from "../ports/repositories";
import type { KhawaterDeps } from "../deps";
import { loadAyat, toView, type KhateraView, type KhateraWithAyat } from "../views";

export const FEED_PAGE_SIZE = 12;

export interface FeedInput {
  sort: FeedSort | "today";
  cursor?: string;
  limit?: number;
}

export interface FeedResult {
  items: KhateraWithAyat[];
  nextCursor: string | null;
  /** The range «آية اليوم» filters on, when that tab is open. */
  today: AyahRange | null;
}

async function viewerOf(deps: KhawaterDeps, ids: string[]) {
  const author = await deps.identity.current();
  const loves = author && ids.length > 0 ? await deps.khawater.lovesBy(author.id, ids) : new Map<string, number>();
  return { authorId: author?.id ?? null, loves };
}

export async function getFeed(deps: KhawaterDeps, input: FeedInput): Promise<FeedResult> {
  const limit = Math.min(Math.max(input.limit ?? FEED_PAGE_SIZE, 1), 30);
  let today: AyahRange | null = null;
  if (input.sort === "today") {
    today = (await currentDailyRange(deps)) ?? null;
    if (!today) return { items: [], nextCursor: null, today: null };
  }

  const page = await deps.khawater.feed({
    sort: input.sort === "loved" ? "loved" : "latest",
    limit,
    cursor: input.cursor,
    on: today ?? undefined,
  });
  const viewer = await viewerOf(deps, page.items.map((item) => item.id));
  const items = await Promise.all(
    page.items.map(async (khatera) => ({
      ...toView(khatera, viewer),
      ayat: await loadAyat(deps.quran, khatera.ranges),
    })),
  );
  return { items, nextCursor: page.nextCursor, today };
}

async function currentDailyRange(deps: KhawaterDeps): Promise<AyahRange | null> {
  const daily = await deps.dailyAyat.latestOnOrBefore(cairoDayOf(deps.clock.now()));
  return daily?.range ?? null;
}

/** One khatera for its own page, with the ayat and recitation by the chosen reciter. */
/**
 * `asAdmin`: the lantern's report links open hidden and waiting khawater too, so a report
 * can be read in place before acting on it.
 */
export async function getKhatera(
  deps: KhawaterDeps,
  shortId: string,
  options: { asAdmin?: boolean } = {},
): Promise<KhateraWithAyat | null> {
  if (!isShortId(shortId)) return null;
  const khatera = await deps.khawater.findByShortId(shortId);
  if (!khatera) return null;
  const viewer = await viewerOf(deps, [khatera.id]);
  // Her own pending or hidden khatera stays visible to her, so she isn't left wondering.
  const own = viewer.authorId === khatera.authorId && khatera.status !== "deleted";
  const adminView = options.asAdmin === true && khatera.status !== "deleted";
  if (!isVisible(khatera) && !own && !adminView) return null;
  const settings = await deps.settings.get();
  return {
    ...toView(khatera, viewer),
    ayat: await loadAyat(deps.quran, khatera.ranges, reciterOrDefault(settings.reciterId)),
  };
}

/** The khawater on either side of this one in the «الأحدث» feed, for previous and next. */
export async function getNeighbors(deps: KhawaterDeps, khatera: { id: string; status: string }) {
  if (khatera.status !== "published") return { newer: null, older: null };
  const found = await deps.khawater.findById(khatera.id);
  return found ? deps.khawater.neighbors(found) : { newer: null, older: null };
}

export interface OnAyahResult {
  range: AyahRange;
  total: number;
  items: KhateraView[];
}

export async function getKhawaterOnAyah(deps: KhawaterDeps, range: AyahRange): Promise<OnAyahResult> {
  const { items, total } = await deps.khawater.onAyah(range, 50);
  const viewer = await viewerOf(deps, items.map((item) => item.id));
  return { range, total, items: items.map((item) => toView(item, viewer)) };
}

/** «٢٤ خاطرة النهارده» on the home card: published since Cairo midnight. */
export async function countToday(deps: KhawaterDeps): Promise<number> {
  return deps.khawater.countPublishedSince(cairoMidnight(cairoDayOf(deps.clock.now())));
}
