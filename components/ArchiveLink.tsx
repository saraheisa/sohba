import Link from "next/link";
import styles from "./ArchiveLink.module.css";

export function ArchiveLink({
  href,
  title,
  label = "الجلسات السابقة",
}: {
  href: string;
  title: string;
  label?: string;
}) {
  return (
    <Link
      className={styles.link}
      href={href}
      prefetch={false}
      transitionTypes={["nav-forward"]}
      aria-label={`${label}، ${title}`}
    >
      {label}
    </Link>
  );
}
