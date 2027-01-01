"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CloseIcon, PauseIcon, PlayIcon } from "../icons";
import styles from "./AudioDock.module.css";

/** A recitation: one or more ayat played one after the other. */
export interface Track {
  id: string;
  title: string;
  reciter: string;
  items: { key: string; url: string }[];
}

interface PlayOptions {
  /** A play the browser may refuse (no tap yet). Fails quietly instead of showing an error. */
  quiet?: boolean;
}

interface AudioState {
  track: Track | null;
  playing: boolean;
  /** 0..1 across the whole track. */
  progress: number;
  play(track: Track, options?: PlayOptions): Promise<boolean>;
  toggle(): void;
  stop(): void;
  isCurrent(trackId: string): boolean;
}

const AudioContext = createContext<AudioState | null>(null);
const LISTEN_KEY = "sohba-ayah-listen";

export function useAudio(): AudioState {
  const value = useContext(AudioContext);
  if (!value) throw new Error("useAudio needs <AudioProvider> (app/layout.tsx)");
  return value;
}

/** True after she chose to listen once; later visits may try to start on their own. */
export function wantsToListen(): boolean {
  try {
    return window.localStorage.getItem(LISTEN_KEY) === "1";
  } catch {
    return false;
  }
}

function remember(listen: boolean) {
  try {
    window.localStorage.setItem(LISTEN_KEY, listen ? "1" : "0");
  } catch {
    /* private mode */
  }
}

/**
 * Mounted once in the root layout. Layouts persist across navigation, so the recitation
 * keeps playing while she moves between pages. Lock-screen and headphone controls work
 * through the Media Session API where the browser supports it.
 */
export function AudioProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [track, setTrack] = useState<Track | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [itemProgress, setItemProgress] = useState(0);

  const start = useCallback(async (quiet: boolean) => {
    const audio = audioRef.current;
    if (!audio) return false;
    try {
      await audio.play();
      return true;
    } catch (error) {
      setPlaying(false);
      if (!quiet && !(error instanceof DOMException && error.name === "AbortError")) {
        console.warn("[audio] play refused", error);
      }
      return false;
    }
  }, []);

  const play = useCallback(
    async (next: Track, options: PlayOptions = {}) => {
      const audio = audioRef.current;
      if (!audio || next.items.length === 0) return false;
      if (track?.id === next.id && audio.src) {
        const ok = await start(Boolean(options.quiet));
        if (ok && !options.quiet) remember(true);
        return ok;
      }
      setTrack(next);
      setIndex(0);
      setItemProgress(0);
      audio.src = next.items[0]!.url;
      const ok = await start(Boolean(options.quiet));
      if (ok && !options.quiet) remember(true);
      return ok;
    },
    [start, track?.id],
  );

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !track) return;
    if (audio.paused) {
      void start(false);
      remember(true);
    } else {
      audio.pause();
      remember(false);
    }
  }, [start, track]);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    audio?.pause();
    audio?.removeAttribute("src");
    audio?.load();
    setTrack(null);
    setPlaying(false);
    remember(false);
  }, []);

  // Move to the next ayah when one ends; stop after the last.
  const onEnded = useCallback(() => {
    if (!track) return;
    const next = index + 1;
    if (next < track.items.length) {
      setIndex(next);
      setItemProgress(0);
      const audio = audioRef.current;
      if (audio) {
        audio.src = track.items[next]!.url;
        void start(true);
      }
    } else {
      setPlaying(false);
      setIndex(0);
      setItemProgress(0);
      if (audioRef.current) audioRef.current.src = track.items[0]!.url;
    }
  }, [index, start, track]);

  useEffect(() => {
    const root = document.documentElement;
    if (track) root.dataset.dock = "on";
    else delete root.dataset.dock;
  }, [track]);

  useEffect(() => {
    if (!track || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    session.metadata = new MediaMetadata({
      title: track.title,
      artist: track.reciter,
      album: "صُحبة",
      artwork: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
    });
    session.setActionHandler("play", () => void start(false));
    session.setActionHandler("pause", () => audioRef.current?.pause());
    session.setActionHandler("stop", stop);
    return () => {
      session.setActionHandler("play", null);
      session.setActionHandler("pause", null);
      session.setActionHandler("stop", null);
    };
  }, [start, stop, track]);

  const progress = track ? (index + itemProgress) / track.items.length : 0;

  const value = useMemo<AudioState>(
    () => ({ track, playing, progress, play, toggle, stop, isCurrent: (id) => track?.id === id }),
    [play, playing, progress, stop, toggle, track],
  );

  return (
    <AudioContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={onEnded}
        onTimeUpdate={(event) => {
          const audio = event.currentTarget;
          if (audio.duration > 0) setItemProgress(Math.min(1, audio.currentTime / audio.duration));
        }}
        hidden
      />
      {track && <DockBar />}
    </AudioContext.Provider>
  );
}

/** The dark bar at the bottom while a recitation is loaded. */
function DockBar() {
  const { track, playing, progress, toggle, stop } = useAudio();
  if (!track) return null;
  return (
    <div className={styles.dock} role="region" aria-label="آية اليوم" data-khawater="">
      <button type="button" className={styles.play} onClick={toggle} aria-label={playing ? "إيقاف" : "تشغيل"}>
        {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
      </button>
      <span className={styles.text}>
        <span className={styles.title}>{track.title}</span>
        <span className={styles.track} aria-hidden="true">
          <span className={styles.fill} style={{ transform: `scaleX(${progress})` }} />
        </span>
      </span>
      {playing && (
        <span className={styles.bars} aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      )}
      <button type="button" className={styles.close} onClick={stop} aria-label="إغلاق المشغل" title="إغلاق">
        <CloseIcon size={18} />
      </button>
    </div>
  );
}
