"use client";

import { useEffect, useRef } from "react";
import { PauseIcon, PlayIcon } from "../icons";
import { type Track, useAudio, wantsToListen } from "./AudioDock";

interface Props {
  track: Track;
  className?: string;
  /** Text beside the icon; leave out for a round icon button. */
  label?: { play: string; pause: string };
  /**
   * Try to start on its own when she chose to listen before. Browsers only allow sound after
   * a tap on the site, so a refusal just leaves the button showing play.
   */
  resumeIfChosen?: boolean;
}

export function ListenButton({ track, className, label, resumeIfChosen = false }: Props) {
  const audio = useAudio();
  const tried = useRef(false);
  const current = audio.isCurrent(track.id);
  const playing = current && audio.playing;

  useEffect(() => {
    if (!resumeIfChosen || tried.current || audio.track) return;
    tried.current = true;
    if (wantsToListen()) void audio.play(track, { quiet: true });
  }, [audio, resumeIfChosen, track]);

  const onClick = () => {
    if (current) audio.toggle();
    else void audio.play(track);
  };

  const text = label ? (playing ? label.pause : label.play) : undefined;

  return (
    <button
      type="button"
      className={className}
      onClick={onClick}
      aria-label={text ? undefined : playing ? "إيقاف" : "تشغيل"}
      aria-pressed={playing}
    >
      {playing ? <PauseIcon size={20} /> : <PlayIcon size={20} />}
      {text && <span>{text}</span>}
    </button>
  );
}
