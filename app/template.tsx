"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, type AnimationEvent, type ReactNode } from "react";
import { isKhawaterPath } from "@/components/loadingCover";

const MOTIONS = ["page-motion", "page-glide", "page-next", "page-prev"];

/**
 * Pages arrive with a short motion. Elsewhere each page is a fresh mount. Inside خواطر the
 * wrapper stays mounted, so the current page stays on screen until the next one is ready (no
 * blank or loading flash), and the new page then glides in without fading from empty: sideways
 * for next/previous.
 */
export default function Template({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const inKhawater = isKhawaterPath(pathname);
  const box = useRef<HTMLDivElement>(null);
  const shown = useRef(pathname);
  const direction = useRef<"next" | "prev" | null>(null);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[rel~='next'], a[rel~='prev']");
      direction.current = link ? (link.getAttribute("rel")?.includes("next") ? "next" : "prev") : null;
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useLayoutEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    const element = box.current;
    if (!element || !inKhawater) return;
    const motion = direction.current === "next" ? "page-next" : direction.current === "prev" ? "page-prev" : "page-glide";
    direction.current = null;
    // The page's own first-arrival effects (cards rising from nothing) stay off from here on.
    element.dataset.soft = "";
    element.classList.remove(...MOTIONS);
    void element.offsetWidth; // restart the animation
    element.classList.add(motion);
  }, [pathname, inKhawater]);

  const clearMotion = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.currentTarget === event.target) event.currentTarget.classList.remove(...MOTIONS);
  };

  return (
    <div ref={box} key={inKhawater ? "khawater" : pathname} className="page-motion" onAnimationEnd={clearMotion}>
      {children}
    </div>
  );
}
