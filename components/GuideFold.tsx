import styles from "./GuideFold.module.css";

export function GuideFold({ title, points }: { title: string; points: string[] }) {
  return (
    <details className={styles.fold}>
      <summary>{title}</summary>
      <ul>
        {points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </details>
  );
}
