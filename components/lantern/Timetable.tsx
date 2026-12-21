"use client";

import { useState } from "react";
import { fromNow, lanternApi, localTime } from "./api";
import type { PanelProps } from "./LanternRoom";
import styles from "./lantern.module.css";

/** What the scheduler will send next, and a button to poke it. */
export function Timetable({ overview, now, reload, onError }: PanelProps) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function poke() {
    setBusy(true);
    setMessage("");
    try {
      const result = await lanternApi.tick();
      setMessage(
        result.dispatched === 0
          ? "صحّيناه، بص حواليه وقال مفيش حاجة ميعادها دلوقتي 😴"
          : `صحي وبعت ${result.dispatched} تذكير ⏰`,
      );
      await reload();
    } catch (error) {
      setMessage(onError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.panel} aria-labelledby="timetable-title">
      <h2 className={styles.panelTitle} id="timetable-title">
        الجدول ⏰
      </h2>
      <p className={styles.fine}>المواعيد بتوقيتك المحلي. كل تذكير بيتبعت مرة واحدة بس، حتى لو المنبّه اتنكش ١٠٠ مرة.</p>
      <ul className={styles.list}>
        {overview.upcoming.map((item) => (
          <li key={item.key}>
            <strong>{item.label}</strong>
            <span>
              {localTime(item.at)} · {fromNow(item.at, now)}
            </span>
          </li>
        ))}
      </ul>
      <button type="button" className={styles.quiet} onClick={() => void poke()} disabled={busy}>
        {busy ? "بنصحّيه…" : "نكّشي المنبّه"}
      </button>
      {message && (
        <p className={styles.note} role="status">
          {message}
        </p>
      )}
    </section>
  );
}
