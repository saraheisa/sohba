"use client";

import { useLayoutEffect, useRef } from "react";
import styles from "./PageSkeleton.module.css";

type Shape = "deck" | "detail" | "compose" | "list";

export function skeletonShape(pathname: string): Shape {
  if (pathname === "/khawater") return "deck";
  if (pathname.startsWith("/k/")) return "detail";
  if (pathname.startsWith("/khawater/new")) return "compose";
  return "list";
}

function Header({ title = 96 }: { title?: number }) {
  return (
    <div className={styles.header}>
      <span className={styles.circle} />
      <span className={styles.bar} style={{ width: title, height: 22 }} />
      <span className={styles.circle} />
    </div>
  );
}

/**
 * Shown over a خواطر page only when the next one is slow to arrive: the shape of the page that
 * is coming, gently shimmering, instead of an empty screen.
 */
export function PageSkeleton({ pathname }: { pathname: string }) {
  const shape = skeletonShape(pathname);
  const cover = useRef<HTMLDivElement>(null);

  // Start right under the Ramadan banner where it is still on screen, else at the very top.
  useLayoutEffect(() => {
    const banner = document.querySelector("[data-banner]");
    const top = banner ? Math.max(0, banner.getBoundingClientRect().bottom) : 0;
    cover.current?.style.setProperty("top", `${top}px`);
  }, []);

  return (
    <div ref={cover} className={styles.cover} data-loading-skeleton={shape} role="status" aria-label="بيحمّل">
      <div className={styles.column}>
        {shape === "deck" && (
          <>
            <Header />
            <div className={styles.pills}>
              <span className={styles.pill} />
              <span className={styles.pill} />
              <span className={styles.pill} />
            </div>
            <div className={styles.cards}>
              <span className={styles.sideCard} />
              <div className={styles.card}>
                <span className={styles.panel} />
                <span className={styles.line} />
                <span className={styles.line} data-short />
                <span className={styles.author}>
                  <span className={styles.dot} />
                  <span className={styles.line} style={{ width: 90 }} />
                </span>
              </div>
              <span className={styles.sideCard} />
            </div>
            <div className={styles.dots}>
              <span /> <span /> <span />
            </div>
          </>
        )}

        {shape === "detail" && (
          <>
            <Header title={64} />
            <span className={styles.mushaf}>
              <span className={styles.glow} />
            </span>
            <span className={styles.author}>
              <span className={styles.avatar} />
              <span className={styles.stack}>
                <span className={styles.line} style={{ width: 110 }} />
                <span className={styles.line} style={{ width: 70, height: 10 }} />
              </span>
            </span>
            <span className={styles.line} />
            <span className={styles.line} />
            <span className={styles.line} data-short />
            <span className={styles.linkRow} />
          </>
        )}

        {shape === "compose" && (
          <>
            <Header title={120} />
            <div className={styles.selectRow}>
              <span className={styles.pill} />
              <span className={styles.select} />
            </div>
            {[0, 1, 2, 3, 4].map((row) => (
              <span key={row} className={styles.row}>
                <span className={styles.badge} />
                <span className={styles.stack}>
                  <span className={styles.line} />
                  <span className={styles.line} data-short />
                </span>
              </span>
            ))}
          </>
        )}

        {shape === "list" && (
          <>
            <Header />
            {[0, 1, 2, 3].map((row) => (
              <span key={row} className={styles.row} data-tall>
                <span className={styles.stack}>
                  <span className={styles.line} style={{ width: 120 }} />
                  <span className={styles.line} />
                  <span className={styles.line} data-short />
                </span>
              </span>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

/** A few rows shaped like ayat, for the picker while a surah loads. */
export function AyahRowsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, row) => (
        <li key={row} className={styles.row} aria-hidden="true">
          <span className={styles.badge} />
          <span className={styles.stack}>
            <span className={styles.line} />
            <span className={styles.line} data-short />
          </span>
        </li>
      ))}
    </>
  );
}
