"use client";

import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HeartIcon, SolidHeart } from "../icons";
import { khawaterApi } from "../client-api";
import { toArabicNumber } from "../format";
import styles from "./LoveButton.module.css";

const drift = [
  { dx: -40, r: -20 },
  { dx: 26, r: 18 },
  { dx: -14, r: -8 },
  { dx: 44, r: 24 },
  { dx: -30, r: -14 },
  { dx: 10, r: 6 },
];

const QUIET_MS = 800;
const MAX_WAIT_MS = 2_000;

interface Props {
  shortId: string;
  count: number;
  mine: number;
  variant?: "card" | "big" | "bar";
  /** Called with the new total, e.g. to update «وصلتهم» beside a big button. */
  onCount?: (total: number) => void;
}

/**
 * «وصلتني»: tap as often as you like. Every tap sends a heart flying up; taps are counted
 * right away and sent in batches after a short pause, so a tapping spree is one request.
 */
export function LoveButton({ shortId, count, mine, variant = "card", onCount }: Props) {
  const [total, setTotal] = useState(count);
  const [own, setOwn] = useState(mine);
  // Each heart flies in a fixed layer over the page, from where the button is, so the
  // hearts never widen the page or a scrolling deck (which made the page jump).
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number }[]>([]);
  const button = useRef<HTMLButtonElement>(null);
  const pending = useRef(0);
  const quietTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstPendingAt = useRef(0);
  const serial = useRef(0);

  const flush = useCallback(() => {
    if (quietTimer.current) clearTimeout(quietTimer.current);
    quietTimer.current = null;
    const batch = pending.current;
    if (batch === 0) return;
    pending.current = 0;
    firstPendingAt.current = 0;
    khawaterApi
      .love(shortId, batch)
      .then(({ total: confirmed }) => {
        // Keep taps made while this batch was on its way.
        setTotal(confirmed + pending.current);
        onCount?.(confirmed + pending.current);
      })
      .catch(() => {
        // The count stays as she saw it; the next batch tries again.
        pending.current += batch;
      });
  }, [onCount, shortId]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);

  function tap() {
    const id = (serial.current += 1);
    const rect = button.current?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : 0;
    const y = rect ? rect.top + rect.height / 2 : 0;
    setBursts((list) => [...list.slice(-5), { id, x, y }]);
    setTimeout(() => setBursts((list) => list.filter((burst) => burst.id !== id)), 1_600);
    const next = total + 1;
    setTotal(next);
    onCount?.(next);
    setOwn((value) => value + 1);
    pending.current += 1;
    if (!firstPendingAt.current) firstPendingAt.current = Date.now();
    if (quietTimer.current) clearTimeout(quietTimer.current);
    if (Date.now() - firstPendingAt.current >= MAX_WAIT_MS) flush();
    else quietTimer.current = setTimeout(flush, QUIET_MS);
  }

  const filled = own > 0;
  return (
    <span className={styles.wrap}>
      <button
        ref={button}
        type="button"
        className={`${styles.button} ${styles[variant]}`}
        data-on={filled}
        onClick={tap}
        aria-label={`وصلتني، ${toArabicNumber(total)}`}
      >
        <HeartIcon size={variant === "big" ? 30 : 20} filled={filled} />
        {variant !== "big" && <span>{toArabicNumber(total)}</span>}
      </button>
      {bursts.length > 0 &&
        createPortal(
          <span className={styles.sky} aria-hidden="true">
            {bursts.map(({ id, x, y }) => {
              const { dx, r } = drift[id % drift.length]!;
              return (
                <SolidHeart
                  key={id}
                  className={styles.flying}
                  style={{ left: x, top: y, "--dx": `${dx}px`, "--r": `${r}deg` } as CSSProperties}
                />
              );
            })}
          </span>,
          document.body,
        )}
    </span>
  );
}
