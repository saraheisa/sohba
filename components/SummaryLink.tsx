import styles from "./SummaryLink.module.css";

export function SummaryLink({ href }: { href?: string }) {
  if (!href) return <span className={styles.missing}>ملخص غير متوفر</span>;

  return (
    <a className={styles.link} href={href} target="_blank" rel="noreferrer">
      ملخص
    </a>
  );
}
