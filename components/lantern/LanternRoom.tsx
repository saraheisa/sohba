"use client";

import { useCallback, useEffect, useState } from "react";
import { LanternIllustration } from "@/components/LanternIllustration";
import type { LanternOverview } from "@/lib/admin/types";
import { LanternError, lanternApi, lanternErrorText } from "./api";
import { DeviceBench } from "./DeviceBench";
import { FutureDrawer } from "./FutureDrawer";
import { DailyAyahDesk, ReciterDesk, ReportsDesk } from "./KhawaterDesks";
import { LanternLock } from "./LanternLock";
import { Logbook } from "./Logbook";
import { Megaphone } from "./Megaphone";
import { Pulse } from "./Pulse";
import { TemplateDesk } from "./TemplateDesk";
import { Timetable } from "./Timetable";
import styles from "./lantern.module.css";

const quips = [
  "أهلاً يا حارسة الفانوس 🏮",
  "كل حاجة هادية… زيادة عن اللزوم 🤔",
  "الشاي جاهز؟ يبقى نبدأ ☕",
  "ممنوع الدخول إلا للي عارفين كلمة السر. إنتِ عارفاها. برافو.",
  "اضغطي على الفانوس كمان، هو بيحب كده.",
];

export interface PanelProps {
  overview: LanternOverview;
  now: number;
  reload: () => Promise<void>;
  /** Call with any admin API error: handles an expired session. */
  onError: (error: unknown) => string;
}

export function LanternRoom({ initiallyUnlocked, configured }: { initiallyUnlocked: boolean; configured: boolean }) {
  const [unlocked, setUnlocked] = useState(initiallyUnlocked);
  const [overview, setOverview] = useState<LanternOverview | null>(null);
  const [loadError, setLoadError] = useState("");
  const [now, setNow] = useState(0);
  const [quip, setQuip] = useState(0);

  const onError = useCallback((error: unknown) => {
    if (error instanceof LanternError && error.code === "locked") setUnlocked(false);
    return lanternErrorText(error);
  }, []);

  const reload = useCallback(async () => {
    try {
      const data = await lanternApi.overview();
      setOverview(data);
      setNow(Date.now());
      setLoadError("");
    } catch (error) {
      setLoadError(onError(error));
    }
  }, [onError]);

  useEffect(() => {
    if (!unlocked) return;
    const first = setTimeout(() => void reload(), 0);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void reload();
    }, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [unlocked, reload]);

  async function lock() {
    await lanternApi.lock().catch(() => undefined);
    setOverview(null);
    setUnlocked(false);
  }

  if (!unlocked) {
    return <LanternLock configured={configured} onUnlocked={() => setUnlocked(true)} />;
  }

  const panelProps = overview ? { overview, now, reload, onError } : null;

  return (
    <div className={styles.room}>
      <header className={styles.roomHeader}>
        <button
          type="button"
          className={styles.lanternButton}
          onClick={() => setQuip((value) => (value + 1) % quips.length)}
          aria-label="اضغطي على الفانوس"
        >
          <LanternIllustration className={styles.headerArt} />
        </button>
        <div className={styles.headerText}>
          <h1 className={styles.title}>ركن الفانوس</h1>
          <p className={styles.lead} aria-live="polite">
            {quips[quip]}
          </p>
        </div>
        <button type="button" className={styles.ghost} onClick={() => void lock()}>
          اطفي الفانوس 🌙
        </button>
      </header>

      {loadError && (
        <p className={styles.error} role="alert">
          {loadError}
        </p>
      )}

      {panelProps ? (
        <div className={styles.grid}>
          <Pulse {...panelProps} />
          <DailyAyahDesk onError={onError} />
          <ReciterDesk onError={onError} />
          <ReportsDesk onError={onError} />
          <TemplateDesk onError={onError} />
          <DeviceBench {...panelProps} />
          <Timetable {...panelProps} />
          <Megaphone {...panelProps} />
          <Logbook {...panelProps} />
          <FutureDrawer />
        </div>
      ) : (
        !loadError && <p className={styles.note}>بنولّع الأنوار…</p>
      )}
    </div>
  );
}
