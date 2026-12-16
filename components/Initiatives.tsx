import { initiatives, initiativesIntro, type Initiative } from "@/data/welcome";
import styles from "./Initiatives.module.css";

export function Initiatives() {
  return (
    <section className={styles.section} aria-labelledby="initiatives">
      <h2 className="section-title" id="initiatives">
        مبادراتنا
      </h2>
      <p className={styles.lead}>{initiativesIntro}</p>
      {initiatives.map((initiative) => (
        <InitiativeCard key={initiative.id} initiative={initiative} />
      ))}
    </section>
  );
}

function InitiativeCard({ initiative }: { initiative: Initiative }) {
  return (
    <details className={styles.card}>
      <summary>
        <span>
          {initiative.title} <span className={styles.by}>· {initiative.by}</span>
        </span>
      </summary>
      <div className={styles.body}>
        {initiative.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        <p className={styles.verse}>
          {initiative.verse}
          {initiative.source && <small>{initiative.source}</small>}
        </p>
      </div>
    </details>
  );
}
