"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AppLoading } from "./AppLoading";
import { GLOW_DURATION, loadingSequenceDuration } from "./loadingTiming";
import styles from "./LoadingGate.module.css";

let introComplete = false;

export function LoadingGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);
  const [seenPath, setSeenPath] = useState(pathname);
  const mode = introComplete ? "glow" : "write";

  if (pathname !== seenPath) {
    setSeenPath(pathname);
    setVisible(true);
  }

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      introComplete = true;
      setVisible(false);
      return;
    }

    const nextMode = introComplete ? "glow" : "write";
    setVisible(true);

    let cancelled = false;
    const duration = nextMode === "write" ? loadingSequenceDuration : GLOW_DURATION;
    const timeoutId = window.setTimeout(() => {
      if (cancelled) return;
      if (nextMode === "write") introComplete = true;
      setVisible(false);
    }, duration * 1000);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [pathname]);

  return (
    <>
      {children}
      {visible ? (
        <div className={styles.overlay}>
          <AppLoading key={`${pathname}-${mode}`} mode={mode} />
        </div>
      ) : null}
    </>
  );
}
