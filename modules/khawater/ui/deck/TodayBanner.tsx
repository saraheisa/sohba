"use client";

import Link from "next/link";
import type { Verse } from "../../domain/verse";
import { type Track, useAudio } from "../audio/AudioDock";
import { AyahText } from "../ayah/AyahText";
import { PauseIcon, PlayIcon } from "../icons";
import styles from "./TodayBanner.module.css";

interface Props {
  label: string;
  reciter: string;
  verses: readonly Verse[];
  track: Track | null;
  writeHref: string;
}

/** Wide screens only: today's ayah across the top of خواطر, playable, with a way to write on it. */
export function TodayBanner({ label, reciter, verses, track, writeHref }: Props) {
  const audio = useAudio();
  const current = track ? audio.isCurrent(track.id) : false;
  const playing = current && audio.playing;
  const progress = current ? audio.progress : 0;

  const toggle = () => {
    if (!track) return;
    if (current) audio.toggle();
    else void audio.play(track);
  };

  return (
    <section className={styles.banner} aria-label="آية اليوم">
      {track && (
        <button type="button" className={styles.play} onClick={toggle} aria-label={playing ? "إيقاف" : "تشغيل آية اليوم"} aria-pressed={playing}>
          {playing ? <PauseIcon size={22} /> : <PlayIcon size={22} />}
        </button>
      )}
      <span className={styles.text}>
        <span className={styles.label}>
          آية اليوم · {label} · {reciter}
        </span>
        {verses.length > 0 && <AyahText verses={verses} className={styles.ayah} />}
        {track && (
          <span className={styles.track} aria-hidden="true">
            <span style={{ width: `${Math.round(progress * 100)}%` }} />
          </span>
        )}
      </span>
      {playing && (
        <span className={styles.bars} aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </span>
      )}
      <Link className={styles.write} href={writeHref} transitionTypes={["nav-forward"]}>
        اكتبي خاطرة عليها
      </Link>
    </section>
  );
}
