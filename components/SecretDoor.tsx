"use client";

import { useRouter } from "next/navigation";
import { useRef, type ReactNode } from "react";

/** Five quick taps on the closing line open ركن الفانوس. Nobody else needs to know. */
export function SecretDoor({ children, className }: { children: ReactNode; className?: string }) {
  const router = useRouter();
  const taps = useRef<number[]>([]);

  const knock = (event: React.MouseEvent) => {
    const now = event.timeStamp;
    taps.current = [...taps.current.filter((at) => now - at < 2_500), now];
    if (taps.current.length >= 5) {
      taps.current = [];
      router.push("/lantern");
    }
  };

  return (
    <p className={className} onClick={knock}>
      {children}
    </p>
  );
}
