import type { CSSProperties } from "react";
import { HandwrittenPhrase } from "./HandwrittenPhrase";
import { handwritingPhrases } from "./handwritingPhrases";
import {
  SUBTITLE_STROKE,
  TITLE_STROKE,
  subtitleStart,
  writingDuration,
} from "./loadingTiming";
import styles from "./AppLoading.module.css";

export function AppLoading({ mode = "write" }: { mode?: "write" | "glow" }) {
  const instant = mode === "glow";

  return (
    <main className={styles.shell} aria-live="polite" aria-busy="true">
      <div className={styles.textWrap} role="status" aria-label="جارٍ تحميل المحتوى">
        <HandwrittenPhrase
          phrase={handwritingPhrases.title}
          className={styles.title}
          strokeDuration={TITLE_STROKE}
          instant={instant}
          style={{ "--load-delay": instant ? "0s" : `${writingDuration}s` } as CSSProperties}
        />
        <HandwrittenPhrase
          phrase={handwritingPhrases.subtitle}
          className={styles.subtitle}
          startDelay={instant ? 0 : subtitleStart}
          strokeDuration={SUBTITLE_STROKE}
          instant={instant}
        />
      </div>
    </main>
  );
}
