"use client";

import { useSyncExternalStore } from "react";
import { ramadanBanner } from "@/lib/ramadan";
import styles from "./RamadanBanner.module.css";

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 30_000);
  return () => clearInterval(id);
}

export function RamadanBanner() {
  const copy = useSyncExternalStore(subscribe, ramadanBanner, ramadanBanner);
  if (!copy) return null;

  return (
    <p className={styles.banner}>
      <span className={styles.dua}>{copy.title}</span>
      {copy.detail && <span className={styles.count}>{copy.detail}</span>}
    </p>
  );
}
