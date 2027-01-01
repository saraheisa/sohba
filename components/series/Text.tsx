import type { ReactNode } from "react";
import styles from "./KnowYourself.module.css";

export function Ayah({ children, source }: { children: ReactNode; source?: string }) {
  return (
    <span className={styles.ayah}>
      <q>{children}</q> {source && <cite>{source}</cite>}
    </span>
  );
}

export function Heading({ id, pages, children }: { id: string; pages?: string; children: ReactNode }) {
  return (
    <header className={styles.heading}>
      <h2 id={id}>{children}</h2>
      {pages && <p>{pages}</p>}
    </header>
  );
}
