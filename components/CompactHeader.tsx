"use client";

import Image from "next/image";
import { useEffect } from "react";
import { usePinnedHeader } from "@/lib/use-pinned-header";
import styles from "./CompactHeader.module.css";

export function CompactHeader({ title }: { title: string }) {
  const pinned = usePinnedHeader();

  useEffect(() => {
    document.documentElement.toggleAttribute("data-header-pinned", pinned);
    return () => document.documentElement.removeAttribute("data-header-pinned");
  }, [pinned]);

  return (
    <header className={pinned ? `${styles.bar} ${styles.visible}` : styles.bar} aria-hidden={!pinned}>
      <Image className={styles.logo} src="/logo.jpg" alt="" width={26} height={26} />
      <p className={styles.title}>{title}</p>
    </header>
  );
}
