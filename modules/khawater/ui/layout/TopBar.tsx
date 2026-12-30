import Link from "next/link";
import type { ReactNode } from "react";
import { BackIcon } from "../icons";
import styles from "./TopBar.module.css";

interface Props {
  back: { href: string; label: string };
  title: ReactNode;
  /** Large Aref Ruqaa title (feed) or the smaller one (inner pages). */
  big?: boolean;
  end?: ReactNode;
}

export function TopBar({ back, title, big = false, end }: Props) {
  return (
    <header className={styles.bar}>
      <Link href={back.href} className={styles.icon} aria-label={back.label} transitionTypes={["nav-back"]}>
        <BackIcon />
      </Link>
      {big ? <h1 className={styles.big}>{title}</h1> : <span className={styles.title}>{title}</span>}
      <span className={styles.end}>{end}</span>
    </header>
  );
}
