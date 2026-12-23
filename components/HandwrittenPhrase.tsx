import type { CSSProperties } from "react";
import type { HandwritingPhrase } from "./handwritingPhrases";
import styles from "./HandwrittenPhrase.module.css";

type HandwrittenPhraseProps = {
  phrase: HandwritingPhrase;
  className?: string;
  startDelay?: number;
  strokeDuration?: number;
  instant?: boolean;
  style?: CSSProperties;
};

export function HandwrittenPhrase({
  phrase,
  className,
  startDelay = 0,
  strokeDuration = 0.34,
  instant = false,
  style,
}: HandwrittenPhraseProps) {
  const step = strokeDuration * 0.7;

  return (
    <svg
      className={className}
      viewBox={phrase.viewBox}
      role="img"
      aria-label={phrase.text}
      style={style}
    >
      {phrase.paths.map((path, index) => (
        <path
          key={`${phrase.text}-${index}`}
          d={path.d}
          className={instant ? styles.instant : styles.stroke}
          style={
            {
              "--path-length": path.length,
              "--delay": `${startDelay + index * step}s`,
              "--draw-duration": `${strokeDuration}s`,
            } as CSSProperties
          }
        />
      ))}
    </svg>
  );
}

export function phraseDuration(pathCount: number, strokeDuration: number) {
  const step = strokeDuration * 0.7;
  return (pathCount - 1) * step + strokeDuration;
}
