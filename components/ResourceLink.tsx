"use client";

import { useSyncExternalStore } from "react";
import { ArchiveLink } from "@/components/ArchiveLink";
import { LocalTime } from "@/components/LocalTime";
import type { Resource } from "@/data/resources";
import { formatCairoClock, isScheduledToday } from "@/lib/schedule";
import styles from "./ResourceLink.module.css";

function subscribeToNothing() {
  return () => {};
}

export function ResourceLink({
  resource,
  markToday = false,
}: {
  resource: Resource;
  markToday?: boolean;
}) {
  const today = useSyncExternalStore(
    subscribeToNothing,
    () => Boolean(markToday && resource.schedule && isScheduledToday(resource.schedule)),
    () => false,
  );
  const link = (
    <a
      className={today ? "resource-link is-today" : "resource-link"}
      href={resource.href}
      target="_blank"
      rel="noreferrer"
    >
      <span className="resource-title">
        {resource.title}
        {resource.schedule && (
          <>
            {" · "}
            <span className="cairo-time">{formatCairoClock(resource.schedule)}</span>{" "}
            <LocalTime schedule={resource.schedule} />
          </>
        )}
      </span>
      {resource.description && (
        <span className="resource-description">{resource.description}</span>
      )}
    </a>
  );

  if (!resource.archiveHref) return link;

  return (
    <div className={styles.group}>
      {link}
      <ArchiveLink
        href={resource.archiveHref}
        title={resource.title}
        label={resource.archiveLabel}
      />
    </div>
  );
}
