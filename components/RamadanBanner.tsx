"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { ramadanBanner } from "@/lib/ramadan";
import styles from "./RamadanBanner.module.css";

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 30_000);
  return () => clearInterval(id);
}

export function RamadanBanner() {
  const copy = useSyncExternalStore(subscribe, ramadanBanner, ramadanBanner);
  const ref = useRef<HTMLParagraphElement>(null);

  // Pages size themselves to the screen minus this banner (--page-height in globals.css),
  // so a short page doesn't scroll by the banner's height.
  useEffect(() => {
    const root = document.documentElement;
    const banner = ref.current;
    if (!banner) {
      root.style.removeProperty("--banner-space");
      return;
    }
    const update = () => root.style.setProperty("--banner-space", `${banner.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(banner);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--banner-space");
    };
  }, [copy]);

  if (!copy) return null;

  return (
    <p className={styles.banner} ref={ref} data-banner="">
      <span className={styles.dua}>{copy.title}</span>
      {copy.detail && <span className={styles.count}>{copy.detail}</span>}
    </p>
  );
}
