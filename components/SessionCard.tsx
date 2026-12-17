import { SessionNote } from "@/components/SessionNote";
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
  const date = formatSessionDate(session.date);

  return (
    <li className={styles.item} data-state={state}>
      <article className={styles.card}>
        <time className={styles.date} dateTime={session.date}>
          {date.hijri}
          {date.gregorian && <span className={styles.gregorian}> ({date.gregorian})</span>}
        </time>
        <h3 className={styles.title}>{session.title}</h3>
        {session.parts && <SessionNote parts={session.parts} />}
        {(session.summaryHref || !session.parts?.length) && (
          <SummaryLink href={session.summaryHref} />
        )}
      </article>
    </li>
  );
}
