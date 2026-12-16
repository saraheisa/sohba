import { ResourceLink } from "@/components/ResourceLink";
import type { ResourceSection as ResourceSectionData } from "@/data/resources";

export function ResourceSection({ section }: { section: ResourceSectionData }) {
  return (
    <section className="resource-section" aria-labelledby={`section-${section.id}`}>
      <h2 className="section-title" id={`section-${section.id}`}>
        {section.title}
      </h2>
      {section.resources.map((resource, index) => (
        <ResourceLink
          key={`${resource.href}-${index}`}
          resource={resource}
          markToday={section.id === "weekly-gatherings"}
        />
      ))}
    </section>
  );
}
