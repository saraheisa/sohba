import type { ReactNode } from "react";
import styles from "./WelcomeCard.module.css";

export function WelcomeCard({
  children,
  note,
}: {
  children: ReactNode;
  note?: string;
}) {
  return (
    <section className={styles.card}>
      <div className={styles.copy}>{children}</div>
      {note && <p className={styles.note}>{note}</p>}
    </section>
  );
}
