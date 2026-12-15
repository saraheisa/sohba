import Link from "next/link";
import styles from "./BackLink.module.css";

export function BackLink() {
  return (
    <Link className={styles.link} href="/" transitionTypes={["nav-back"]}>
      الروابط الثابتة
    </Link>
  );
}
