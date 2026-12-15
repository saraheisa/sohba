import { ArchiveLink } from "@/components/ArchiveLink";
import { LocalTime } from "@/components/LocalTime";
import type { Resource } from "@/data/resources";
import styles from "./ResourceLink.module.css";

export function ResourceLink({ resource }: { resource: Resource }) {
  const link = (
    <a className="resource-link" href={resource.href} target="_blank" rel="noreferrer">
      <span className="resource-title">
        {resource.title}
        {resource.schedule && <> · <LocalTime schedule={resource.schedule} /></>}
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
      <ArchiveLink href={resource.archiveHref} title={resource.title} />
    </div>
  );
}
