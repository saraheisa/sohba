"use client";

import { useEffect, useState, type RefObject } from "react";

const focalRatio = 0.72;

export function useScrollHighlight(
  containerRef: RefObject<HTMLElement | null>,
  itemCount: number,
) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || itemCount === 0) return;

    const items = [...container.querySelectorAll<HTMLElement>(":scope > li")];
    let frame = 0;

    const update = () => {
      const canScroll = document.documentElement.scrollHeight > window.innerHeight + 24;
      const focal = window.innerHeight * focalRatio;
      let next = 0;

      if (canScroll) {
        let bestDistance = Number.POSITIVE_INFINITY;
        items.forEach((item, index) => {
          const rect = item.getBoundingClientRect();
          const distance = Math.abs(rect.top + rect.height / 2 - focal);
          if (distance < bestDistance) {
            bestDistance = distance;
            next = index;
          }
        });
      }

      setActiveIndex((current) => (current === next ? current : next));
    };

    const requestUpdate = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    };

    update();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
    };
  }, [containerRef, itemCount]);

  return activeIndex;
}
