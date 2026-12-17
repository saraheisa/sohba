import { LocalTime } from "@/components/LocalTime";
import type { Majlis } from "@/data/majlis";
import { formatCairoSchedule } from "@/lib/schedule";
import styles from "./MajlisInfo.module.css";

export function MajlisInfo({ majlis }: { majlis: Majlis }) {
  return (
    <header className={styles.info}>
      <h1 className={styles.title}>{majlis.title}</h1>
      <p className={styles.theme}>{majlis.theme}</p>
      {majlis.place && <p className={styles.detail}>{majlis.place}</p>}
      <p className={styles.detail}>{majlis.host}</p>
      <p className={styles.when}>
        <span>{formatCairoSchedule(majlis.schedule)}</span>
        <LocalTime schedule={majlis.schedule} />
      </p>
      <a className="resource-link" href={majlis.joinHref} target="_blank" rel="noreferrer">
        <span className="resource-title">{majlis.joinLabel ?? "رابط المجلس"}</span>
      </a>
    </header>
  );
}
