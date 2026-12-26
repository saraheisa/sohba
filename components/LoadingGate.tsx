"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AppLoading } from "./AppLoading";
import {
  isKhawaterPath,
  isRouteContentReady,
  navigationTargetFromClick,
  QUIET_NAV_GRACE_MS,
  setDocumentLoading,
} from "./loadingCover";
import { GLOW_DURATION, loadingSequenceDuration } from "./loadingTiming";
import styles from "./LoadingGate.module.css";

let introComplete = false;

const overlayStyle = {
  position: "fixed",
  inset: 0,
  zIndex: 2147483647,
  background: "#fbf7ee",
} as const;

export function LoadingGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);
  const [seenPath, setSeenPath] = useState(pathname);
  const [cycle, setCycle] = useState(0);
  const pendingNav = useRef(false);
  // A move between خواطر screens: no cover unless the next page is slow.
  const quietNav = useRef(false);
  const shownPath = useRef(pathname);
  const startedAt = useRef(0);
  const mode = introComplete ? "glow" : "write";
  const pathChanged = pathname !== seenPath;

  if (pathChanged) {
    setSeenPath(pathname);
    if (!quietNav.current) {
      setVisible(true);
      if (!pendingNav.current) setCycle((value) => value + 1);
    }
  }

  const showOverlay = visible || pathChanged;

  useEffect(() => {
    const beginLoading = () => {
      pendingNav.current = true;
      startedAt.current = performance.now();
      setVisible(true);
      setCycle((value) => value + 1);
      setDocumentLoading(true);
    };

    let graceTimer = 0;
    const beginQuietly = (from: string, to: string) => {
      if (!isKhawaterPath(from) || !isKhawaterPath(to)) return false;
      window.clearTimeout(graceTimer);
      quietNav.current = true;
      pendingNav.current = true;
      graceTimer = window.setTimeout(() => {
        // Still waiting after the grace period: show the cover after all.
        const arrived = window.location.pathname === to && isRouteContentReady();
        quietNav.current = false;
        if (!arrived) beginLoading();
      }, QUIET_NAV_GRACE_MS);
      return true;
    };

    const onClick = (event: MouseEvent) => {
      const target = navigationTargetFromClick(event);
      if (!target) return;
      if (beginQuietly(window.location.pathname, target.pathname)) return;
      beginLoading();
    };

    const onPopState = () => {
      if (beginQuietly(shownPath.current, window.location.pathname)) return;
      beginLoading();
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
      window.clearTimeout(graceTimer);
    };
  }, []);

  useEffect(() => {
    pendingNav.current = false;
    shownPath.current = pathname;
  }, [pathname]);

  useEffect(() => {
    startedAt.current = performance.now();
  }, [cycle]);

  useEffect(() => {
    setDocumentLoading(true);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nextMode = introComplete ? "glow" : "write";
    const minMs = reduceMotion
      ? 0
      : (nextMode === "write" ? loadingSequenceDuration : GLOW_DURATION) * 1000;

    let cancelled = false;
    let done = false;
    let frame = 0;
    let interval = 0;

    const finish = () => {
      if (cancelled || done) return;
      done = true;
      if (nextMode === "write") introComplete = true;
      setVisible(false);
      setDocumentLoading(false);
    };

    if (startedAt.current === 0) startedAt.current = performance.now();

    const tick = () => {
      if (cancelled) return;
      const elapsed = performance.now() - startedAt.current;
      if (isRouteContentReady() && elapsed >= minMs) {
        finish();
      }
    };

    frame = window.requestAnimationFrame(function loop() {
      tick();
      if (!cancelled) frame = window.requestAnimationFrame(loop);
    });
    interval = window.setInterval(tick, 50);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      window.clearInterval(interval);
    };
  }, [pathname, cycle]);

  return (
    <>
      <div className="app-content" aria-hidden={showOverlay} inert={showOverlay || undefined}>
        {children}
      </div>
      {showOverlay ? (
        <div className={styles.overlay} data-loading-overlay="" style={overlayStyle}>
          <AppLoading key={`${cycle}-${mode}`} mode={mode} />
        </div>
      ) : null}
    </>
  );
}
