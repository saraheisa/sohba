import { type AyahRange, rangesLabel } from "../domain/ayah-range";
import { initialOf, shownName } from "../domain/author";
import type { Khatera, KhateraStatus } from "../domain/khatera";
import type { Reciter } from "../domain/reciters";
import type { QuranProvider, Verse } from "../domain/verse";
import type { QuranGateway } from "./ports/services";

/** What the screens get: plain data, safe to send to the browser. */
export interface KhateraView {
  id: string;
  shortId: string;
  name: string;
  initial: string;
  anonymous: boolean;
  body: string;
  ranges: AyahRange[];
  label: string;
  loveCount: number;
  /** How many times this visitor sent «وصلتني». */
  myLoves: number;
  isOwner: boolean;
  status: KhateraStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AyatView {
  verses: Verse[];
  provider: QuranProvider | null;
}

export interface KhateraWithAyat extends KhateraView {
  ayat: AyatView;
}

export function toView(khatera: Khatera, viewer: { authorId: string | null; loves?: Map<string, number> }): KhateraView {
  return {
    id: khatera.id,
    shortId: khatera.shortId,
    name: shownName(khatera.authorName),
    initial: initialOf(khatera.authorName),
    anonymous: khatera.authorName === null,
    body: khatera.body,
    ranges: khatera.ranges,
    label: rangesLabel(khatera.ranges),
    loveCount: khatera.loveCount,
    myLoves: viewer.loves?.get(khatera.id) ?? 0,
    isOwner: viewer.authorId !== null && viewer.authorId === khatera.authorId,
    status: khatera.status,
    createdAt: khatera.createdAt.toISOString(),
    updatedAt: khatera.updatedAt.toISOString(),
  };
}

/**
 * Loads the ayat of several ranges in order. A provider failure leaves the card without its
 * ayah text rather than failing the whole page.
 */
export async function loadAyat(
  quran: QuranGateway,
  ranges: readonly AyahRange[],
  reciter?: Reciter,
): Promise<AyatView> {
  try {
    const results = await Promise.all(ranges.map((range) => quran.getVerses(range, { reciter })));
    return { verses: results.flatMap((result) => result.verses), provider: results[0]?.provider ?? null };
  } catch {
    return { verses: [], provider: null };
  }
}
