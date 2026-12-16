"use client";

import { useEffect, useState } from "react";

const revealAfter = 120;

export function usePinnedHeader() {
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = Math.max(window.scrollY, 0);
      const delta = y - lastY;
      lastY = y;

      setPinned((current) => {
        if (y < revealAfter) return false;
        if (delta < -6) return true;
        if (delta > 6) return false;
        return current;
      });
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return pinned;
}
