import { z } from "zod";
import type { AyahRange } from "../../domain/ayah-range";
import { isValidAyah } from "../../domain/surahs";
import type { Verse, VersesResult } from "../../domain/verse";
import type { QuranGateway, VerseOptions } from "../../application/ports/services";
import { fetchJson, type FetchLike, ProviderError } from "./http";

/**
 * AlQuran Cloud (https://alquran.cloud/api): free, no key. The fallback when Quran
 * Foundation fails, and the word search. Text is shown exactly as returned.
 */
const API = "https://api.alquran.cloud/v1";
const AUDIO_CDN = "https://cdn.islamic.network/quran/audio/128";
const TEXT_EDITION = "quran-uthmani";
const SEARCH_EDITION = "quran-simple-clean";

const ayahSchema = z.object({ number: z.number(), numberInSurah: z.number(), text: z.string() });
const surahSchema = z.object({ code: z.number(), data: z.object({ number: z.number(), ayahs: z.array(ayahSchema) }) });
const searchSchema = z.object({
  code: z.number(),
  data: z
    .object({
      matches: z.array(
        z.object({ number: z.number(), numberInSurah: z.number(), text: z.string(), surah: z.object({ number: z.number() }) }),
      ),
    })
    .or(z.string()),
});

export function alquranAudioUrl(edition: string, globalNumber: number): string {
  return `${AUDIO_CDN}/${encodeURIComponent(edition)}/${globalNumber}.mp3`;
}

export class AlQuranCloudGateway implements QuranGateway {
  private readonly fetcher: FetchLike;

  constructor(fetcher?: FetchLike) {
    this.fetcher = fetcher ?? ((input, init) => fetch(input, init));
  }

  async getVerses(range: AyahRange, options: VerseOptions = {}): Promise<VersesResult> {
    const params = new URLSearchParams({ offset: String(range.from - 1), limit: String(range.to - range.from + 1) });
    const raw = await fetchJson<unknown>(this.fetcher, "alquran-cloud", `${API}/surah/${range.surah}/${TEXT_EDITION}?${params}`);
    const parsed = surahSchema.parse(raw);
    const verses: Verse[] = parsed.data.ayahs
      .filter((ayah) => ayah.numberInSurah >= range.from && ayah.numberInSurah <= range.to)
      .map((ayah) => ({
        key: `${range.surah}:${ayah.numberInSurah}`,
        surah: range.surah,
        ayah: ayah.numberInSurah,
        text: ayah.text,
        audio: options.reciter?.alquranEdition
          ? { url: alquranAudioUrl(options.reciter.alquranEdition, ayah.number), segments: [] }
          : undefined,
      }));
    if (verses.length !== range.to - range.from + 1) {
      throw new ProviderError("alquran-cloud", 0, `expected ${range.to - range.from + 1} verses, got ${verses.length}`);
    }
    return { verses, provider: "alquran-cloud" };
  }

  async search(text: string, limit: number): Promise<Verse[]> {
    const word = text.trim();
    if (word.length < 2) return [];
    const raw = await fetchJson<unknown>(
      this.fetcher,
      "alquran-cloud",
      `${API}/search/${encodeURIComponent(word)}/all/${SEARCH_EDITION}`,
    );
    const parsed = searchSchema.safeParse(raw);
    // No matches comes back as a 404 or a string message, not an empty list.
    if (!parsed.success || typeof parsed.data.data === "string") return [];
    return parsed.data.data.matches
      .filter((match) => isValidAyah(match.surah.number, match.numberInSurah))
      .slice(0, limit)
      .map((match) => ({
        key: `${match.surah.number}:${match.numberInSurah}`,
        surah: match.surah.number,
        ayah: match.numberInSurah,
        text: match.text,
      }));
  }
}
