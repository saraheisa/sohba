import Link from "next/link";
import styles from "./ArchiveLink.module.css";

export function ArchiveLink({ href, title }: { href: string; title: string }) {
  return (
    <Link
      className={styles.link}
      href={href}
      transitionTypes={["nav-forward"]}
      aria-label={`الجلسات السابقة، ${title}`}
    >
      الجلسات السابقة
    </Link>
  );
}
