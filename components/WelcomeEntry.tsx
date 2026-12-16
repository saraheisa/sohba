import Link from "next/link";
import styles from "./WelcomeEntry.module.css";

export function WelcomeEntry() {
  return (
    <Link className={styles.link} href="/welcome" transitionTypes={["nav-forward"]}>
      جديد معانا ابدأ هنا
    </Link>
  );
}
