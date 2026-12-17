import { SessionTimeline } from "@/components/SessionTimeline";
import type { Session } from "@/data/majlis";

export function PreviousSessions({
  sessions,
  heading = "الجلسات السابقة",
  order = "newest",
}: {
  sessions: Session[];
  heading?: string;
  order?: "newest" | "oldest";
}) {
  return (
    <section className="resource-section" aria-labelledby="council-sessions">
      <h2 className="section-title" id="council-sessions">
        {heading}
      </h2>
      <SessionTimeline sessions={sessions} order={order} />
    </section>
  );
}
