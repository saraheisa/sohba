"use client";

import { usePathname } from "next/navigation";
import type { AnimationEvent, ReactNode } from "react";

export default function Template({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  const clearMotion = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.currentTarget === event.target) event.currentTarget.classList.remove("page-motion");
  };

  return (
    <div key={pathname} className="page-motion" onAnimationEnd={clearMotion}>
      {children}
    </div>
  );
}
