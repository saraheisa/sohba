import { LocalTime } from "@/components/LocalTime";
import type { Resource } from "@/data/resources";

export function ResourceLink({ resource }: { resource: Resource }) {
  return (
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
}
