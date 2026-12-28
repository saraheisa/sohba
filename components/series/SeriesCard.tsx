import Link from "next/link";
import { ShipScene } from "@/components/series/ShipScene";
import type { Series } from "@/data/majlis";
import { SeriesDate } from "@/components/series/SeriesDate";
import styles from "./SeriesCard.module.css";

export function SeriesCard({ series }: { series: Series }) {
  return (
    <section className={styles.card} aria-labelledby="series-title">
      <div className={styles.cover}>
        <ShipScene />
        <h2 className={styles.title} id="series-title">
          {series.title}
        </h2>
      </div>
      <ol className={styles.lessons}>
        {series.lessons.map((lesson) => (
          <li key={lesson.href}>
            <Link className={styles.lesson} href={lesson.href} transitionTypes={["nav-forward"]}>
              <strong>{lesson.title}</strong>
              <span>{lesson.summary}</span>
              <SeriesDate date={lesson.date} />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
