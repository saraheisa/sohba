import { z } from "zod";
import type { AyahRange } from "../../domain/ayah-range";
import type { Verse, VersesResult } from "../../domain/verse";
import type { QuranGateway, VerseOptions } from "../../application/ports/services";
import { fetchJson, type FetchLike, ProviderError } from "./http";

/**
 * Quran Foundation Content API v4 (https://api-docs.quran.foundation).
 * OAuth2 client credentials; every call sends x-auth-token and x-client-id.
 * Terms: credit Quran Foundation and the reciter, keep the text unaltered, don't keep
 * content longer than a week (our cache keeps it 6 days).
 */
export interface QuranFoundationConfig {
  clientId: string;
  clientSecret: string;
  env: "production" | "prelive";
  fetch?: FetchLike;
  now?: () => number;
}

const hosts = {
  production: {
    token: "https://oauth2.quran.foundation/oauth2/token",
    api: "https://apis.quran.foundation/content/api/v4",
  },
  prelive: {
    token: "https://prelive-oauth2.quran.foundation/oauth2/token",
    api: "https://apis-prelive.quran.foundation/content/api/v4",
  },
} as const;

const AUDIO_BASE = "https://verses.quran.foundation/";
const PER_PAGE = 50;

const tokenSchema = z.object({ access_token: z.string().min(1), expires_in: z.number().positive() });

const segmentSchema = z.array(z.number());
const verseSchema = z.object({
  verse_key: z.string(),
  verse_number: z.number(),
  text_uthmani: z.string(),
  audio: z
    .object({ url: z.string(), segments: z.array(segmentSchema).optional().nullable() })
    .optional()
    .nullable(),
});
const versesSchema = z.object({ verses: z.array(verseSchema) });

/** Relative URLs resolve against verses.quran.foundation; protocol-relative ones get https. */
export function resolveAudioUrl(url: string): string {
  if (url.startsWith("//")) return `https:${url}`;
  if (/^https?:\/\//.test(url)) return url.replace(/^http:/, "https:");
  return new URL(url.replace(/^\//, ""), AUDIO_BASE).href;
}

/** Segments come as [from, to, startMs, endMs] or [word, startMs, endMs]; keep [word, startMs, endMs]. */
function toSegments(raw: number[][] | null | undefined): [number, number, number][] {
  return (raw ?? []).flatMap((segment) => {
    if (segment.length >= 4) return [[segment[0]!, segment[2]!, segment[3]!] as [number, number, number]];
    if (segment.length === 3) return [[segment[0]!, segment[1]!, segment[2]!] as [number, number, number]];
    return [];
  });
}

export class QuranFoundationGateway implements QuranGateway {
  private token: { value: string; expiresAt: number } | null = null;
  private pendingToken: Promise<string> | null = null;
  private readonly fetcher: FetchLike;
  private readonly now: () => number;

  constructor(private readonly config: QuranFoundationConfig) {
    this.fetcher = config.fetch ?? ((input, init) => fetch(input, init));
    this.now = config.now ?? Date.now;
  }

  /** Cached until 30 s before it expires; only one token request in flight at a time. */
  private async accessToken(forceNew = false): Promise<string> {
    if (!forceNew && this.token && this.token.expiresAt - 30_000 > this.now()) return this.token.value;
    if (this.pendingToken) return this.pendingToken;
    this.pendingToken = (async () => {
      const basic = Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString("base64");
      const raw = await fetchJson<unknown>(this.fetcher, "quran-foundation", hosts[this.config.env].token, {
        method: "POST",
        headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
        body: "grant_type=client_credentials&scope=content",
      });
      const parsed = tokenSchema.parse(raw);
      this.token = { value: parsed.access_token, expiresAt: this.now() + parsed.expires_in * 1000 };
      return parsed.access_token;
    })().finally(() => {
      this.pendingToken = null;
    });
    return this.pendingToken;
  }

  /** On a 401 the token is renewed once and the call retried once. */
  private async get(path: string): Promise<unknown> {
    const call = async (token: string) =>
      fetchJson<unknown>(this.fetcher, "quran-foundation", `${hosts[this.config.env].api}${path}`, {
        headers: { "x-auth-token": token, "x-client-id": this.config.clientId, Accept: "application/json" },
      });
    try {
      return await call(await this.accessToken());
    } catch (error) {
      if (error instanceof ProviderError && error.status === 401) return call(await this.accessToken(true));
      throw error;
    }
  }

  async getVerses(range: AyahRange, options: VerseOptions = {}): Promise<VersesResult> {
    const firstPage = Math.floor((range.from - 1) / PER_PAGE) + 1;
    const lastPage = Math.floor((range.to - 1) / PER_PAGE) + 1;
    const pages: number[] = [];
    for (let page = firstPage; page <= lastPage; page += 1) pages.push(page);

    const results = await Promise.all(
      pages.map(async (page) => {
        const params = new URLSearchParams({
          words: "false",
          fields: "text_uthmani",
          per_page: String(PER_PAGE),
          page: String(page),
        });
        if (options.reciter) params.set("audio", String(options.reciter.qfRecitationId));
        return versesSchema.parse(await this.get(`/verses/by_chapter/${range.surah}?${params}`)).verses;
      }),
    );

    const verses: Verse[] = results
      .flat()
      .filter((verse) => verse.verse_number >= range.from && verse.verse_number <= range.to)
      .map((verse) => ({
        key: verse.verse_key,
        surah: range.surah,
        ayah: verse.verse_number,
        text: verse.text_uthmani,
        audio: verse.audio?.url
          ? { url: resolveAudioUrl(verse.audio.url), segments: toSegments(verse.audio.segments) }
          : undefined,
      }));

    if (verses.length !== range.to - range.from + 1) {
      throw new ProviderError("quran-foundation", 0, `expected ${range.to - range.from + 1} verses, got ${verses.length}`);
    }
    return { verses, provider: "quran-foundation" };
  }

  /** Search needs separate approval from Quran Foundation; the fallback provider handles it. */
  async search(): Promise<Verse[]> {
    return [];
  }
}
