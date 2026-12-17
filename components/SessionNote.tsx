import type { SessionPart } from "@/data/majlis";
import styles from "./SessionNote.module.css";

export function SessionNote({ parts }: { parts: SessionPart[] }) {
  return (
    <div className={styles.body}>
      {parts.map((part, index) => {
        if (part.type === "text") return <p key={index}>{part.text}</p>;

        if (part.type === "points") {
          return (
            <ul key={index} className={styles.points}>
              {part.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          );
        }

        return (
          <a key={part.href} className={styles.link} href={part.href} target="_blank" rel="noreferrer">
            {part.label}
          </a>
        );
      })}
    </div>
  );
}
