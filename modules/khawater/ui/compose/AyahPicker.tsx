"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { type AyahRange, rangesFromAyat, rangesLabel } from "../../domain/ayah-range";
import { findSurahs, getSurah, SURAHS } from "../../domain/surahs";
import type { Verse } from "../../domain/verse";
import { errorText, khawaterApi } from "../client-api";
import { toArabicNumber } from "../format";
import { CloseIcon, SearchIcon } from "../icons";
import { Sheet } from "../sheet/Sheet";
import styles from "./Compose.module.css";

const CHUNK = 50;

interface Props {
  initial: AyahRange[];
  dailyRange: AyahRange | null;
  onClose: () => void;
  onNext: (ranges: AyahRange[]) => void;
}

function countText(count: number): string {
  if (count === 0) return "اختاري آية أو أكتر";
  if (count === 1) return "آية واحدة";
  if (count === 2) return "آيتين";
  return `${toArabicNumber(count)} آيات`;
}

/** "2:255", "البقرة 255", "البقرة" → a surah and maybe an ayah. Null means "search the words". */
function parseQuery(query: string): { surah: number; ayah?: number } | null {
  const text = query.trim().replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
  const key = /^(\d{1,3})\s*[:：]\s*(\d{1,3})$/.exec(text);
  if (key && getSurah(Number(key[1]))) return { surah: Number(key[1]), ayah: Number(key[2]) };
  const named = /^(.*?)(?:\s+(\d{1,3}))?$/.exec(text);
  const name = named?.[1]?.trim() ?? "";
  if (/^\d{1,3}$/.test(name) && getSurah(Number(name))) return { surah: Number(name) };
  if (name.length >= 2) {
    const found = findSurahs(name);
    if (found.length === 1 || (found.length > 1 && named?.[2])) {
      return { surah: found[0]!.number, ayah: named?.[2] ? Number(named[2]) : undefined };
    }
  }
  return null;
}

export function AyahPicker({ initial, dailyRange, onClose, onNext }: Props) {
  const first = initial[0];
  const [surah, setSurah] = useState(first?.surah ?? dailyRange?.surah ?? 1);
  const [selected, setSelected] = useState<number[]>(
    () => initial.filter((range) => range.surah === first?.surah).flatMap((range) => {
      const list: number[] = [];
      for (let ayah = range.from; ayah <= range.to; ayah += 1) list.push(ayah);
      return list;
    }),
  );
  // Tagged with their surah, so a surah switch never shows the previous surah's ayat.
  const [loaded, setLoaded] = useState<{ surah: number; verses: Verse[] }>({ surah: 0, verses: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Verse[] | null>(null);
  const [surahList, setSurahList] = useState(false);
  const [filter, setFilter] = useState("");
  const info = getSurah(surah)!;

  const loadChunk = useCallback(async (number: number, from: number, replace = false) => {
    const total = getSurah(number)!.ayahCount;
    const to = Math.min(total, from + CHUNK - 1);
    setLoading(true);
    setError("");
    try {
      const result = await khawaterApi.verses(`${number}:${from}-${to}`);
      setLoaded((current) =>
        current.surah === number && !replace
          ? { surah: number, verses: [...current.verses, ...result.verses] }
          : { surah: number, verses: result.verses },
      );
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setLoading(false);
    }
  }, []);

  // Opening a surah: long surahs open where the chosen ayah is, not at the start.
  useEffect(() => {
    let cancelled = false;
    const target = selected[0] ?? 1;
    const from = target > CHUNK ? Math.floor((target - 1) / CHUNK) * CHUNK + 1 : 1;
    const to = Math.min(getSurah(surah)!.ayahCount, from + CHUNK - 1);
    khawaterApi
      .verses(`${surah}:${from}-${to}`)
      .then((result) => {
        if (!cancelled) setLoaded({ surah, verses: result.verses });
      })
      .catch((failure: unknown) => {
        if (cancelled) return;
        setLoaded({ surah, verses: [] });
        setError(errorText(failure));
      });
    return () => {
      cancelled = true;
    };
    // Selection changes must not reload the surah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surah]);

  const opening = loaded.surah !== surah;
  const verses = opening ? [] : loaded.verses;
  const firstLoaded = verses[0]?.ayah ?? 1;
  const lastLoaded = verses[verses.length - 1]?.ayah ?? 0;

  function chooseSurah(number: number, ayah?: number) {
    setSurahList(false);
    setResults(null);
    if (number !== surah) {
      setSelected(ayah ? [ayah] : []);
      setError("");
      setSurah(number);
    } else if (ayah) {
      setSelected((list) => (list.includes(ayah) ? list : [...list, ayah].sort((a, b) => a - b)));
    }
  }

  async function search() {
    const parsed = parseQuery(query);
    if (parsed) {
      chooseSurah(parsed.surah, parsed.ayah && parsed.ayah <= getSurah(parsed.surah)!.ayahCount ? parsed.ayah : undefined);
      return;
    }
    if (query.trim().length < 2) return;
    setLoading(true);
    try {
      setResults((await khawaterApi.search(query.trim())).verses);
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setLoading(false);
    }
  }

  function toggle(ayah: number) {
    setSelected((list) => (list.includes(ayah) ? list.filter((item) => item !== ayah) : [...list, ayah].sort((a, b) => a - b)));
  }

  const ranges = useMemo(() => rangesFromAyat(surah, selected), [selected, surah]);
  const filtered = useMemo(() => findSurahs(filter), [filter]);

  return (
    <div className={styles.screen} data-page-shell>
      <header className={styles.header}>
        <button type="button" className={styles.iconButton} onClick={onClose} aria-label="إغلاق">
          <CloseIcon />
        </button>
        <h1 className={styles.title}>اختاري الآيات</h1>
        <span className={styles.spacer} />
      </header>

      <div className={styles.pickerTop}>
        <form
          className={styles.search}
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            void search();
          }}
        >
          <SearchIcon size={18} />
          <input
            type="search"
            enterKeyHint="search"
            aria-label="بحث في القرآن"
            placeholder="سورة، رقم آية، أو كلمة… مثلا: يسرا"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              if (!event.target.value) setResults(null);
            }}
          />
        </form>
        <div className={styles.chips}>
          <button type="button" className={styles.chip} aria-pressed={!results} onClick={() => setResults(null)}>
            {info.name} · {toArabicNumber(info.ayahCount)} {info.ayahCount <= 10 ? "آيات" : "آية"}
          </button>
          {dailyRange && (
            <button
              type="button"
              className={styles.chip}
              onClick={() => {
                const list: number[] = [];
                for (let ayah = dailyRange.from; ayah <= dailyRange.to; ayah += 1) list.push(ayah);
                setResults(null);
                setSelected(list);
                if (dailyRange.surah !== surah) setSurah(dailyRange.surah);
              }}
            >
              آية اليوم
            </button>
          )}
          <button type="button" className={styles.chip} onClick={() => setSurahList(true)}>
            كل السور
          </button>
        </div>
      </div>

      {results ? (
        <ol className={styles.ayat}>
          {results.length === 0 && <li className={styles.note}>ما لقيناش الكلمة دي</li>}
          {results.map((verse) => (
            <li key={verse.key}>
              <button type="button" className={styles.ayahRow} onClick={() => chooseSurah(verse.surah, verse.ayah)}>
                <span className={styles.badge}>{toArabicNumber(verse.ayah)}</span>
                <span className={styles.ayahText} translate="no">
                  {verse.text}
                  <small className={styles.where}>{getSurah(verse.surah)?.name}</small>
                </span>
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <ol className={styles.ayat}>
          {firstLoaded > 1 && (
            <li>
              <button type="button" className={styles.loadMore} onClick={() => void loadChunk(surah, 1, true)}>
                الآيات من الأول
              </button>
            </li>
          )}
          {verses.map((verse) => {
            const on = selected.includes(verse.ayah);
            return (
              <li key={verse.key}>
                <button type="button" className={styles.ayahRow} aria-pressed={on} onClick={() => toggle(verse.ayah)}>
                  <span className={styles.badge}>{toArabicNumber(verse.ayah)}</span>
                  <span className={styles.ayahText} translate="no">
                    {verse.text}
                  </span>
                </button>
              </li>
            );
          })}
          {(loading || opening) && <li className={styles.note}>بيحمّل…</li>}
          {error && (
            <li className={styles.note}>
              {error}{" "}
              <button type="button" className={styles.linkButton} onClick={() => void loadChunk(surah, lastLoaded + 1 || 1)}>
                حاولي تاني
              </button>
            </li>
          )}
          {!loading && lastLoaded > 0 && lastLoaded < info.ayahCount && (
            <li>
              <button type="button" className={styles.loadMore} onClick={() => void loadChunk(surah, lastLoaded + 1)}>
                باقي السورة
              </button>
            </li>
          )}
        </ol>
      )}

      <footer className={styles.footer}>
        <span className={styles.summary}>
          <b>{countText(selected.length)}</b>
          <span>{selected.length > 0 ? rangesLabel(ranges) : ""}</span>
        </span>
        <button type="button" className={styles.next} disabled={selected.length === 0} onClick={() => onNext(ranges)}>
          التالي
        </button>
      </footer>

      <Sheet open={surahList} onClose={() => setSurahList(false)} label="كل السور">
        <input
          className={styles.filter}
          type="search"
          placeholder="اسم السورة"
          aria-label="اسم السورة"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
        <ol className={styles.surahList}>
          {(filter ? filtered : SURAHS).map((item) => (
            <li key={item.number}>
              <button type="button" className={styles.surahRow} aria-current={item.number === surah} onClick={() => chooseSurah(item.number)}>
                <span className={styles.badge}>{toArabicNumber(item.number)}</span>
                <span>{item.name}</span>
                <small>{toArabicNumber(item.ayahCount)}</small>
              </button>
            </li>
          ))}
        </ol>
      </Sheet>
    </div>
  );
}
