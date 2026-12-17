"use client";

import { useRef } from "react";
import { SessionCard, type TimelineState } from "@/components/SessionCard";
import type { Session } from "@/data/majlis";
import { byDate } from "@/lib/sort-sessions";
import { useScrollHighlight } from "@/lib/use-scroll-highlight";
import styles from "./SessionTimeline.module.css";

export function SessionTimeline({
  sessions,
  order = "newest",
}: {
  sessions: Session[];
  order?: "newest" | "oldest";
}) {
  const ordered = byDate(sessions, order);
  const listRef = useRef<HTMLOListElement>(null);
  const activeIndex = useScrollHighlight(listRef, ordered.length);

  if (ordered.length === 0) {
    return <p className={styles.empty}>لا توجد جلسات سابقة بعد</p>;
  }

  return (
    <ol className={styles.list} ref={listRef}>
      {ordered.map((session, index) => (
        <SessionCard
          key={session.date}
          session={session}
          state={timelineState(index, activeIndex)}
        />
      ))}
    </ol>
  );
}

function timelineState(index: number, activeIndex: number | null): TimelineState {
  if (activeIndex === null || index > activeIndex) return "upcoming";
  if (index === activeIndex) return "active";
  return "passed";
}
