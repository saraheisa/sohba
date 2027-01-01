"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import type { FeedResult } from "../../application/use-cases/read-khawater";
import type { KhateraWithAyat } from "../../application/views";
import { errorText, khawaterApi } from "../client-api";
import { toArabicNumber } from "../format";
import { BackIcon, NextIcon, PlusIcon } from "../icons";
import { ShareSheet, type Shareable } from "../share/ShareSheet";
import { KhateraCard } from "./KhateraCard";
import styles from "./SwipeDeck.module.css";

export type DeckSort = "latest" | "loved" | "today";

const tabs: { sort: DeckSort; label: string }[] = [
  { sort: "latest", label: "الأحدث" },
  { sort: "loved", label: "الأكثر إعجابًا" },
  { sort: "today", label: "آية اليوم" },
];

interface Props {
  initial: FeedResult;
  initialSort: DeckSort;
}

function shareable(item: KhateraWithAyat): Shareable {
  return {
    shortId: item.shortId,
    name: item.name,
    label: item.label,
    ayahPreview: item.ayat.verses.map((verse) => verse.text).join(" "),
    body: item.body,
  };
}

/**
 * Mobile first: a horizontal deck with CSS scroll snap, the next card peeking. The focused
 * card is worked out from the scroll position and drives the side cards' fade and tilt.
 * Wide screens get the same cards as a grid (pure CSS). More cards load near the end.
 */
const SLOW_SWITCH_MS = 450;

/** Tells each card how far it is from the middle of the deck (-1 to 1, 0 in the middle). */
function track(deck: HTMLElement, step: number) {
  if (window.matchMedia("(min-width: 1024px)").matches) return; // grid on wide screens
  const middle = deck.clientWidth / 2;
  const cards = [...deck.children] as HTMLElement[];
  // Read every position first, then write: mixing the two makes the browser lay the page out
  // again for each card on every scroll frame.
  const centers = cards.map((card) => card.offsetLeft - deck.scrollLeft + card.offsetWidth / 2);
  cards.forEach((card, index) => {
    const d = Math.max(-1, Math.min(1, (centers[index]! - middle) / step));
    const value = d.toFixed(3);
    // Cards far from the middle stay put once placed, so a long feed costs no more per frame.
    if (card.dataset.tracked !== undefined && card.style.getPropertyValue("--track-d") === value) return;
    card.style.setProperty("--track-d", value);
    card.style.setProperty("--track-far", Math.abs(d).toFixed(3));
    card.dataset.tracked = "";
  });
}
const FADE_OUT_MS = 200;

export function SwipeDeck({ initial, initialSort }: Props) {
  const [sort, setSort] = useState<DeckSort>(initialSort);
  const [items, setItems] = useState(initial.items);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [focus, setFocus] = useState(0);
  const [loading, setLoading] = useState(false);
  // Switching tabs: the shown cards fade out, then the new set is dealt in like on first load.
  // The skeleton only shows if the new set is slow to arrive, so a quick switch has no flash.
  const [switching, setSwitching] = useState(false);
  const [round, setRound] = useState(0);
  const shown = useRef(initial.items.length);
  const [error, setError] = useState("");
  const [sharing, setSharing] = useState<Shareable | null>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const loadingMore = useRef(false);

  const load = useCallback(async (nextSort: DeckSort, after: string | null) => {
    let slow: ReturnType<typeof setTimeout> | undefined;
    if (after) loadingMore.current = true;
    else if (shown.current > 0) {
      setSwitching(true);
      slow = setTimeout(() => setLoading(true), SLOW_SWITCH_MS);
    } else setLoading(true);
    setError("");
    try {
      const request = khawaterApi.feed(nextSort, after);
      // Let the old cards finish stepping back before the new ones are dealt in.
      if (slow) await new Promise((resolve) => setTimeout(resolve, FADE_OUT_MS));
      const page = await request;
      setItems((current) => {
        const next = after ? [...current, ...page.items] : page.items;
        shown.current = next.length;
        return next;
      });
      setCursor(page.nextCursor);
      if (!after) {
        setFocus(0);
        setRound((value) => value + 1);
      }
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      clearTimeout(slow);
      loadingMore.current = false;
      setLoading(false);
      setSwitching(false);
    }
  }, []);

  function pick(next: DeckSort) {
    if (next === sort) return;
    setSort(next);
    const url = new URL(window.location.href);
    if (next === "latest") url.searchParams.delete("sort");
    else url.searchParams.set("sort", next);
    window.history.replaceState(null, "", url);
    void load(next, null);
  }

  // Which card sits in the middle. RTL scroll positions are negative in modern browsers.
  const onScroll = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const deck = deckRef.current;
      const first = deck?.firstElementChild as HTMLElement | null;
      if (!deck || !first) return;
      const step = first.offsetWidth + 12;
      track(deck, step);
      const index = Math.min(items.length - 1, Math.max(0, Math.round(Math.abs(deck.scrollLeft) / step)));
      setFocus(index);
      if (cursor && !loadingMore.current && index >= items.length - 3) void load(sort, cursor);
    });
  };

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // Place every card for the deck's current scroll before the first paint of a new set.
  useLayoutEffect(() => {
    const deck = deckRef.current;
    const first = deck?.firstElementChild as HTMLElement | null;
    if (deck && first) track(deck, first.offsetWidth + 12);
  }, [items, round]);

  function go(delta: number) {
    const deck = deckRef.current;
    const card = deck?.children[focus + delta] as HTMLElement | undefined;
    card?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }

  useEffect(() => {
    const onOnline = () => setError("");
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  const empty = !loading && items.length === 0;
  const dots = items.slice(0, Math.min(items.length, 9));

  return (
    <div className={styles.wrap}>
      <nav className={styles.tabs} aria-label="ترتيب">
        {tabs.map((tab) => (
          <button
            key={tab.sort}
            type="button"
            className={styles.tab}
            aria-pressed={sort === tab.sort}
            onClick={() => pick(tab.sort)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div key={round} className={styles.stage} data-switching={switching && !loading} data-first={round === 0}>
      {loading ? (
        <div className={styles.skeleton} aria-busy="true" aria-label="بيحمّل">
          <div className={styles.skPanel} />
          <div className={styles.skLine} />
          <div className={styles.skLine} data-short />
        </div>
      ) : empty ? (
        <div className={styles.empty}>
          <svg className={styles.float} width="96" height="96" viewBox="0 0 100 100" aria-hidden="true">
            <g fill="none" stroke="#d9a14e" strokeWidth="2">
              <rect x="22" y="22" width="56" height="56" />
              <rect x="22" y="22" width="56" height="56" transform="rotate(45 50 50)" />
              <circle cx="50" cy="50" r="16" />
            </g>
          </svg>
          <h2 className={styles.emptyTitle}>
            {sort === "today" ? "لسه مفيش خواطر على آية النهارده" : "لسه مفيش خواطر"}
          </h2>
          <Link
            className={styles.primary}
            href={sort === "today" ? "/khawater/new?today=1" : "/khawater/new"}
            transitionTypes={["nav-forward"]}
          >
            <PlusIcon size={18} />
            اكتبي أول خاطرة
          </Link>
        </div>
      ) : (
        <>
          <div
            ref={deckRef}
            className={styles.deck}
            onScroll={onScroll}
            aria-roledescription="carousel"
            aria-label="خواطر"
            tabIndex={0}
            onKeyDown={(event) => {
              // In a right-to-left deck, the left arrow moves forward.
              if (event.key === "ArrowLeft") go(1);
              if (event.key === "ArrowRight") go(-1);
            }}
          >
            {items.map((item, index) => (
              <KhateraCard
                key={item.id}
                item={item}
                index={index}
                focused={index === focus}
                side={index === focus ? 0 : index < focus ? -1 : 1}
                onShare={(chosen) => setSharing(shareable(chosen))}
              />
            ))}
          </div>
          <div className={styles.pager}>
            <button type="button" className={styles.step} onClick={() => go(-1)} disabled={focus === 0} aria-label="السابقة">
              <BackIcon size={18} />
            </button>
            <span className={styles.dots} aria-hidden="true">
              {dots.map((item, index) => (
                <span key={item.id} className={styles.dot} data-on={index === Math.min(focus, dots.length - 1)} />
              ))}
            </span>
            <span className={styles.counter} aria-live="polite">
              {toArabicNumber(focus + 1)} من {toArabicNumber(items.length)}
              {cursor ? "+" : ""}
            </span>
            <button
              type="button"
              className={styles.step}
              onClick={() => go(1)}
              disabled={focus >= items.length - 1}
              aria-label="التالية"
            >
              <NextIcon size={18} />
            </button>
          </div>
          {cursor && (
            <button type="button" className={styles.more} onClick={() => void load(sort, cursor)}>
              خواطر تانية
            </button>
          )}
        </>
      )}

      </div>

      {error && (
        <div className={styles.toast} role="status">
          <span>{error}</span>
          <button type="button" onClick={() => void load(sort, null)}>
            حاولي تاني
          </button>
        </div>
      )}

      <ShareSheet item={sharing} onClose={() => setSharing(null)} />
    </div>
  );
}
