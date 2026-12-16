import { SessionTimeline } from "@/components/SessionTimeline";
import type { Session } from "@/data/majlis";

export function PreviousSessions({ sessions }: { sessions: Session[] }) {
  return (
    <section className="resource-section" aria-labelledby="previous-sessions">
      <h2 className="section-title" id="previous-sessions">
        الجلسات السابقة
      </h2>
      <SessionTimeline sessions={sessions} />
    </section>
  );
}
