"use client";

import { useEffect, useState } from "react";
import { AppLoading } from "./AppLoading";
import { QUIET_NAV_GRACE_MS } from "./loadingCover";

/**
 * Loading fallback for the خواطر screens: nothing for a moment (most pages arrive by
 * then), and the usual glow only if the page is slow.
 */
export function QuietLoading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), QUIET_NAV_GRACE_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return slow ? <AppLoading mode="glow" /> : <div aria-busy="true" style={{ minHeight: "var(--page-height, 100dvh)" }} />;
}
