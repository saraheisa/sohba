import Link from "next/link";
import styles from "./pages.module.css";

/** Shown in production until DATABASE_URL is set, so nothing is ever written to memory there. */
export function KhawaterOff() {
  return (
    <main className={styles.page} data-page-shell>
      <div className={`${styles.column} ${styles.centered}`}>
        <h1 className={styles.heading}>خواطر</h1>
        <p className={styles.muted}>قريبًا إن شاء الله</p>
        <Link className={styles.secondary} href="/">
          الرئيسية
        </Link>
      </div>
    </main>
  );
}
