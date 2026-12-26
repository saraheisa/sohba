import { describe, expect, it } from "vitest";
import { getReciter } from "../../domain/reciters";
import { MemoryCache } from "../cache/key-value-cache";
import { AlQuranCloudGateway, alquranAudioUrl } from "./alquran-cloud-gateway";
import type { FetchLike } from "./http";
import { QuranFoundationGateway, resolveAudioUrl } from "./quran-foundation-gateway";
import { CachedQuranGateway, FallbackQuranGateway } from "./resilient-gateway";

/**
 * Responses below follow the shapes in each provider's documentation (Quran Foundation
 * Content API v4 verses/by_chapter, AlQuran Cloud /surah). They are not recorded from the
 * live APIs, so check them against stage once credentials exist.
 */
type Handler = (url: string, init?: RequestInit) => { status?: number; body: unknown };

function fakeFetch(handler: Handler): FetchLike & { calls: string[] } {
  const calls: string[] = [];
  const fn = (async (url: string, init?: RequestInit) => {
    calls.push(url);
    const { status = 200, body } = handler(url, init);
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  }) as FetchLike & { calls: string[] };
  fn.calls = calls;
  return fn;
}

function qfVerses(surah: number, page: number, perPage: number, total: number, audio = false) {
  const verses = [];
  for (let n = (page - 1) * perPage + 1; n <= Math.min(total, page * perPage); n += 1) {
    verses.push({
      verse_key: `${surah}:${n}`,
      verse_number: n,
      text_uthmani: `نص ${n}`,
      ...(audio ? { audio: { url: `Alafasy/mp3/${String(surah).padStart(3, "0")}${String(n).padStart(3, "0")}.mp3`, segments: [[0, 1, 0, 500]] } } : {}),
    });
  }
  return { verses };
}

const alafasy = getReciter("alafasy")!;

describe("Quran Foundation gateway", () => {
  it("gets a token once, sends the headers, and resolves audio URLs", async () => {
    let tokens = 0;
    const fetcher = fakeFetch((url, init) => {
      if (url.includes("oauth2")) {
        tokens += 1;
        expect(init?.headers).toMatchObject({ Authorization: expect.stringMatching(/^Basic /) });
        return { body: { access_token: "t1", expires_in: 3600 } };
      }
      const headers = init?.headers as Record<string, string>;
      expect(headers["x-auth-token"]).toBe("t1");
      expect(headers["x-client-id"]).toBe("client");
      const page = Number(new URL(url).searchParams.get("page"));
      return { body: qfVerses(2, page, 50, 286, true) };
    });
    const gateway = new QuranFoundationGateway({ clientId: "client", clientSecret: "secret", env: "production", fetch: fetcher });

    const result = await gateway.getVerses({ surah: 2, from: 48, to: 52 }, { reciter: alafasy });
    expect(result.provider).toBe("quran-foundation");
    expect(result.verses.map((verse) => verse.ayah)).toEqual([48, 49, 50, 51, 52]);
    expect(result.verses[0]!.audio?.url).toBe("https://verses.quran.foundation/Alafasy/mp3/002048.mp3");
    expect(result.verses[0]!.audio?.segments).toEqual([[0, 0, 500]]);
    expect(fetcher.calls.filter((url) => url.includes("/verses/by_chapter/2")).length).toBe(2);
    expect(fetcher.calls.some((url) => url.includes("audio=7"))).toBe(true);

    await gateway.getVerses({ surah: 2, from: 1, to: 1 });
    expect(tokens).toBe(1);
  });

  it("renews the token once on a 401", async () => {
    let tokens = 0;
    let rejected = false;
    const fetcher = fakeFetch((url) => {
      if (url.includes("oauth2")) {
        tokens += 1;
        return { body: { access_token: `t${tokens}`, expires_in: 3600 } };
      }
      if (!rejected) {
        rejected = true;
        return { status: 401, body: {} };
      }
      return { body: qfVerses(94, 1, 50, 8) };
    });
    const gateway = new QuranFoundationGateway({ clientId: "c", clientSecret: "s", env: "production", fetch: fetcher });
    const result = await gateway.getVerses({ surah: 94, from: 5, to: 6 });
    expect(result.verses).toHaveLength(2);
    expect(tokens).toBe(2);
  });

  it("resolves the three audio URL forms", () => {
    expect(resolveAudioUrl("//mirrors.quranicaudio.com/a.mp3")).toBe("https://mirrors.quranicaudio.com/a.mp3");
    expect(resolveAudioUrl("http://x.test/a.mp3")).toBe("https://x.test/a.mp3");
    expect(resolveAudioUrl("/Husary/mp3/001001.mp3")).toBe("https://verses.quran.foundation/Husary/mp3/001001.mp3");
  });
});

describe("AlQuran Cloud gateway", () => {
  it("reads a range with offset and limit and builds CDN audio URLs", async () => {
    const fetcher = fakeFetch((url) => {
      expect(url).toContain("/surah/94/quran-uthmani?offset=4&limit=2");
      return {
        body: {
          code: 200,
          data: {
            number: 94,
            ayahs: [
              { number: 6129, numberInSurah: 5, text: "فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا" },
              { number: 6130, numberInSurah: 6, text: "إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا" },
            ],
          },
        },
      };
    });
    const result = await new AlQuranCloudGateway(fetcher).getVerses({ surah: 94, from: 5, to: 6 }, { reciter: alafasy });
    expect(result.provider).toBe("alquran-cloud");
    expect(result.verses[1]!.audio?.url).toBe(alquranAudioUrl("ar.alafasy", 6130));
    expect(alquranAudioUrl("ar.alafasy", 6130)).toBe("https://cdn.islamic.network/quran/audio/128/ar.alafasy/6130.mp3");

    // A Quran.com-only reciter: the ayat still come back, with no audio in another voice.
    const ghamdi = await new AlQuranCloudGateway(fetcher).getVerses({ surah: 94, from: 5, to: 6 }, { reciter: getReciter("ghamdi")! });
    expect(ghamdi.verses.map((verse) => verse.audio)).toEqual([undefined, undefined]);
  });

  it("returns no results when search finds nothing", async () => {
    const fetcher = fakeFetch(() => ({ status: 404, body: { code: 404, data: "No results" } }));
    await expect(new AlQuranCloudGateway(fetcher).search("كلمة", 10)).rejects.toThrow();
    const empty = fakeFetch(() => ({ body: { code: 200, data: "No results" } }));
    expect(await new AlQuranCloudGateway(empty).search("كلمة", 10)).toEqual([]);
  });
});

describe("fallback and cache", () => {
  const range = { surah: 94, from: 5, to: 6 };
  const okResult = { verses: [{ key: "94:5", surah: 94, ayah: 5, text: "x" }], provider: "alquran-cloud" as const };

  it("serves the fallback when the primary fails, and logs it", async () => {
    const events: string[] = [];
    const gateway = new FallbackQuranGateway(
      { getVerses: async () => Promise.reject(new Error("down")), search: async () => [] },
      { getVerses: async () => okResult, search: async () => [] },
      { warn: (event) => events.push(event) },
    );
    expect(await gateway.getVerses(range)).toEqual(okResult);
    expect(events).toEqual(["quran-fallback"]);
  });

  it("times out a slow primary", async () => {
    const gateway = new FallbackQuranGateway(
      { getVerses: () => new Promise(() => undefined), search: async () => [] },
      { getVerses: async () => okResult, search: async () => [] },
      { warn: () => undefined },
      20,
    );
    expect((await gateway.getVerses(range)).provider).toBe("alquran-cloud");
  });

  it("caches by range and reciter", async () => {
    let calls = 0;
    const gateway = new CachedQuranGateway(
      {
        getVerses: async () => {
          calls += 1;
          return okResult;
        },
        search: async () => [],
      },
      new MemoryCache(),
    );
    await gateway.getVerses(range);
    await gateway.getVerses(range);
    await gateway.getVerses(range, { reciter: alafasy });
    expect(calls).toBe(2);
  });
});
