import Link from "next/link";
import { ShipScene } from "@/components/series/ShipScene";
import type { Series } from "@/data/majlis";
import { SeriesDate } from "@/components/series/SeriesDate";
import styles from "./SeriesCard.module.css";

/** Opens the newest lesson. Earlier ones are in the sessions list below the card. */
export function SeriesCard({ series }: { series: Series }) {
  const latest = series.lessons.at(-1);

  return (
    <section className={styles.card} aria-labelledby="series-title">
      <div className={styles.cover}>
        <ShipScene />
        <h2 className={styles.title} id="series-title">
          {series.title}
        </h2>
      </div>
      {latest && (
        <div className={styles.latest}>
          <Link className={styles.lesson} href={latest.href} transitionTypes={["nav-forward"]}>
            <strong>{latest.title}</strong>
            <span>{latest.summary}</span>
            <SeriesDate date={latest.date} />
          </Link>
        </div>
      )}
    </section>
  );
}
