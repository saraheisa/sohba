import type { AyatView } from "../../application/views";
import type { Track } from "./AudioDock";

/** A playable track from loaded ayat; null when the provider sent no audio. */
export function trackFrom(id: string, title: string, reciter: string, ayat: AyatView): Track | null {
  const items = ayat.verses.flatMap((verse) => (verse.audio ? [{ key: verse.key, url: verse.audio.url }] : []));
  return items.length > 0 ? { id, title, reciter, items } : null;
}
