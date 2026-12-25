"use client";

import { type Track, useAudio } from "../audio/AudioDock";
import { ListenButton } from "../audio/ListenButton";
import styles from "./KhawaterHomeCard.module.css";

/** Play today's ayah from the home card; it keeps playing in the bar while she browses. */
export function HomeListen({ track, reciter }: { track: Track; reciter: string }) {
  const audio = useAudio();
  const playing = audio.isCurrent(track.id) && audio.playing;
  return (
    <div className={styles.listen}>
      <ListenButton track={track} className={styles.play} resumeIfChosen />
      <span className={styles.status}>
        <span className={styles.statusText}>{playing ? "بتسمعي آية اليوم" : "اسمعي آية اليوم"}</span>
        <span className={styles.reciter}>{reciter}</span>
      </span>
      {playing && (
        <span className={styles.bars} aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </span>
      )}
    </div>
  );
}
