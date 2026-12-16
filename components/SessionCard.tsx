import { SummaryLink } from "@/components/SummaryLink";
import type { Session } from "@/data/majlis";
import { formatSessionDate } from "@/lib/format-session-date";
import styles from "./SessionCard.module.css";

export type TimelineState = "passed" | "active" | "upcoming";

export function SessionCard({
  session,
  state,
}: {
  session: Session;
  state: TimelineState;
}) {
  return (
    <li className={styles.item} data-state={state}>
      <article className={styles.card}>
        <time className={styles.date} dateTime={session.date}>
          {formatSessionDate(session.date)}
        </time>
        <h3 className={styles.title}>{session.title}</h3>
        <SummaryLink href={session.summaryHref} />
      </article>
    </li>
  );
}
