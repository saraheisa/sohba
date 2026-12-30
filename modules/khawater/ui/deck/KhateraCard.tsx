"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import type { KhateraWithAyat } from "../../application/views";
import { AyahText, ayatLength } from "../ayah/AyahText";
import { ayahFontSize, LONG_AYAH_CHARS, toneFor, whenText } from "../format";
import { Rosette, ShareIcon, StarMark } from "../icons";
import { LoveButton } from "../love/LoveButton";
import styles from "./KhateraCard.module.css";

interface Props {
  item: KhateraWithAyat;
  index: number;
  focused: boolean;
  /** -1 before the focused card, 1 after it, 0 for the focused one: sets the tilt direction. */
  side: -1 | 0 | 1;
  onShare: (item: KhateraWithAyat) => void;
}

/**
 * One framed card: the ayah on a deep panel with a double gold frame, then the khatera
 * clamped to three lines, the author, «وصلتني» and share.
 */
export function KhateraCard({ item, index, focused, side, onShare }: Props) {
  const length = ayatLength(item.ayat.verses);
  const long = length > LONG_AYAH_CHARS;
  const tone = toneFor(item.id);

  return (
    <article
      className={styles.card}
      data-focused={focused}
      data-side={side}
      aria-roledescription="خاطرة"
      aria-label={`${item.name} · ${item.label}`}
      style={{ "--tone": tone, "--deal-delay": `${Math.min(index, 4) * 90}ms` } as CSSProperties}
    >
      <Link
        href={`/k/${item.shortId}`}
        className={styles.panel}
        transitionTypes={["nav-forward"]}
        aria-label={`افتحي خاطرة ${item.name} على ${item.label}`}
      >
        <Rosette className={styles.rosette} />
        <span className={styles.ref}>
          <StarMark />
          {item.label}
          <StarMark />
        </span>
        <div className={styles.ayahBox} data-long={long}>
          {item.ayat.verses.length > 0 ? (
            <AyahText
              verses={item.ayat.verses}
              className={styles.ayah}
              style={{ fontSize: ayahFontSize(length), lineHeight: long ? 2 : 2.15 }}
            />
          ) : (
            <p className={styles.missing}>الآيات مش راضية تحمّل دلوقتي</p>
          )}
        </div>
        {long && <span className={styles.full}>الآية كاملة</span>}
      </Link>
      <div className={styles.body}>
        <p className={styles.text}>{item.body}</p>
        <div className={styles.meta}>
          <span className={styles.avatar} aria-hidden="true">
            {item.initial}
          </span>
          <span className={styles.who}>
            <span className={styles.name}>{item.name}</span>
            <time className={styles.time} dateTime={item.createdAt} suppressHydrationWarning>
              {whenText(item.createdAt)}
            </time>
          </span>
          <LoveButton shortId={item.shortId} count={item.loveCount} mine={item.myLoves} />
          <button type="button" className={styles.share} onClick={() => onShare(item)} aria-label="مشاركة">
            <ShareIcon size={18} />
          </button>
        </div>
      </div>
    </article>
  );
}
