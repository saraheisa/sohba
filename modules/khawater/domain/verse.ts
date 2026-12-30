/**
 * One ayah as the app uses it, whichever provider it came from. The text is shown exactly
 * as the provider returned it, never edited.
 */
export interface VerseAudio {
  url: string;
  /** [wordIndex, startMs, endMs] for highlighting the word being recited; may be empty. */
  segments: [number, number, number][];
}

export interface Verse {
  key: string;
  surah: number;
  ayah: number;
  text: string;
  audio?: VerseAudio;
}

export type QuranProvider = "quran-foundation" | "alquran-cloud";

export interface VersesResult {
  verses: Verse[];
  /** Who served it, for the credit line under the ayah. */
  provider: QuranProvider;
}

export const PROVIDER_CREDIT: Record<QuranProvider, string> = {
  "quran-foundation": "Quran Foundation",
  "alquran-cloud": "AlQuran Cloud",
};
