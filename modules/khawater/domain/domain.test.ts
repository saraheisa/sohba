import { describe, expect, it } from "vitest";
import {
  normalizeRanges,
  parseRangeKey,
  rangeKey,
  rangeLabel,
  rangesFromAyat,
  rangesLabel,
  toArabicNumber,
} from "./ayah-range";
import { ANONYMOUS_NAME, initialOf, normalizeDisplayName, shownName } from "./author";
import { addDays, cairoDayOf, cairoMidnight, validateDay } from "./daily-ayah";
import { DomainError } from "./errors";
import { isShortId, makeShortId, normalizeBody } from "./khatera";
import { clampLoveDelta } from "./love";
import { RECITERS, reciterOrDefault } from "./reciters";
import { findSurahs, globalAyahNumber, normalizeArabic, SURAHS, TOTAL_AYAT } from "./surahs";

const code = (fn: () => unknown) => {
  try {
    fn();
  } catch (error) {
    return error instanceof DomainError ? error.code : "other";
  }
  return null;
};

describe("surahs", () => {
  it("has 114 surahs and 6236 ayat", () => {
    expect(SURAHS).toHaveLength(114);
    expect(SURAHS.reduce((sum, surah) => sum + surah.ayahCount, 0)).toBe(TOTAL_AYAT);
  });

  it("numbers ayat globally", () => {
    expect(globalAyahNumber(1, 1)).toBe(1);
    expect(globalAyahNumber(2, 255)).toBe(262);
    expect(globalAyahNumber(114, 6)).toBe(6236);
    expect(() => globalAyahNumber(1, 8)).toThrow();
  });

  it("finds surahs by name without tashkeel or ال", () => {
    expect(normalizeArabic("البقرة")).toBe(normalizeArabic("بقره"));
    expect(findSurahs("الشرح").map((surah) => surah.number)).toEqual([94]);
    expect(findSurahs("سورة الكهف")[0]?.number).toBe(18);
  });
});

describe("ayah ranges", () => {
  it("merges touching and overlapping runs", () => {
    expect(normalizeRanges([{ surah: 94, from: 6, to: 6 }, { surah: 94, from: 5, to: 5 }, { surah: 94, from: 8, to: 8 }])).toEqual([
      { surah: 94, from: 5, to: 6 },
      { surah: 94, from: 8, to: 8 },
    ]);
  });

  it("rejects ayat that don't exist and too many ayat", () => {
    expect(code(() => normalizeRanges([{ surah: 1, from: 1, to: 8 }]))).toBe("invalid-range");
    expect(code(() => normalizeRanges([{ surah: 2, from: 1, to: 41 }]))).toBe("too-many-ayat");
    expect(code(() => normalizeRanges([]))).toBe("invalid-range");
    const six = [1, 3, 5, 7, 9, 11].map((ayah) => ({ surah: 2, from: ayah, to: ayah }));
    expect(code(() => normalizeRanges(six))).toBe("too-many-ranges");
  });

  it("builds ranges from picked ayat", () => {
    expect(rangesFromAyat(94, [8, 5, 6])).toEqual([
      { surah: 94, from: 5, to: 6 },
      { surah: 94, from: 8, to: 8 },
    ]);
  });

  it("labels and parses keys", () => {
    expect(rangeLabel({ surah: 94, from: 5, to: 6 })).toBe("الشرح · ٥–٦");
    expect(rangesLabel([{ surah: 94, from: 5, to: 6 }, { surah: 94, from: 8, to: 8 }])).toBe("الشرح · ٥–٦، ٨");
    expect(parseRangeKey("2:255")).toEqual({ surah: 2, from: 255, to: 255 });
    expect(parseRangeKey("94:5-6")).toEqual({ surah: 94, from: 5, to: 6 });
    expect(parseRangeKey("1:9")).toBeNull();
    expect(rangeKey({ surah: 94, from: 5, to: 6 })).toBe("94:5-6");
    expect(toArabicNumber(1204)).toBe("١٬٢٠٤");
  });
});

describe("khatera text and names", () => {
  it("strips links and extra blank lines, and checks length", () => {
    expect(normalizeBody("  شوفي https://spam.example/x ده\n\n\n\nكلام جميل جدا  ")).toBe("شوفي  ده\n\nكلام جميل جدا");
    expect(code(() => normalizeBody("قصير"))).toBe("body-too-short");
    expect(code(() => normalizeBody("ا".repeat(1001)))).toBe("body-too-long");
  });

  it("treats an empty name as anonymous", () => {
    expect(normalizeDisplayName("  ")).toBeNull();
    expect(normalizeDisplayName("  سارة   أحمد ")).toBe("سارة أحمد");
    expect(code(() => normalizeDisplayName("س"))).toBe("name-invalid");
    expect(code(() => normalizeDisplayName("www.spam.com"))).toBe("name-invalid");
    expect(shownName(null)).toBe(ANONYMOUS_NAME);
    expect(initialOf(null)).toBe("؟");
    expect(initialOf("مريم")).toBe("م");
  });

  it("makes 8-character short ids", () => {
    const id = makeShortId((size) => Uint8Array.from({ length: size }, (_, index) => index * 31));
    expect(isShortId(id)).toBe(true);
    expect(isShortId("abc")).toBe(false);
  });

  it("caps «وصلتني» batches", () => {
    expect(clampLoveDelta(3)).toBe(3);
    expect(clampLoveDelta(500)).toBe(50);
    expect(clampLoveDelta(-4)).toBe(0);
    expect(clampLoveDelta("7")).toBe(0);
  });
});

describe("cairo days", () => {
  it("uses the Cairo calendar", () => {
    // 23:30 UTC on Dec 24 is already Dec 25 in Cairo (UTC+2).
    expect(cairoDayOf(new Date("2026-12-24T23:30:00Z"))).toBe("2026-12-25");
    expect(cairoMidnight("2026-12-25").toISOString()).toBe("2026-12-24T22:00:00.000Z");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(code(() => validateDay("2026-02-30"))).toBe("invalid-day");
  });
});

describe("reciters", () => {
  it("falls back to the default reciter", () => {
    expect(reciterOrDefault("nobody").id).toBe("alafasy");
    expect(new Set(RECITERS.map((reciter) => reciter.id)).size).toBe(RECITERS.length);
  });
});
