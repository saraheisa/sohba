import Link from "next/link";
import { connection } from "next/server";
import { getDailyAyah } from "../../application/use-cases/daily-ayah";
import { countToday } from "../../application/use-cases/read-khawater";
import { rangeLabel } from "../../domain/ayah-range";
import { isKhawaterEnabled, khawaterDeps } from "../../container";
import { trackFrom } from "../audio/tracks";
import { AyahText } from "../ayah/AyahText";
import { khawaterCount } from "../format";
import { Rosette } from "../icons";
import { HomeListen } from "./HomeListen";
import styles from "./KhawaterHomeCard.module.css";

/**
 * The home page entry: today's ayah with its recitation and the way into خواطر.
 * Any failure hides the card rather than breaking the home page.
 */
export async function KhawaterHomeCard() {
  await connection();
  let deps;
  try {
    if (!isKhawaterEnabled()) return null;
    deps = khawaterDeps();
  } catch (error) {
    console.error("[khawater] home card hidden", error);
    return null;
  }
  const [daily, today] = await Promise.all([
    getDailyAyah(deps).catch(() => null),
    countToday(deps).catch(() => null),
  ]);
  const track = daily ? trackFrom(`daily:${daily.day}`, `آية اليوم · ${rangeLabel(daily.range)}`, daily.reciter.name, daily.ayat) : null;

  return (
    <section className={styles.card} aria-label="خواطر" data-khawater="">
      <Rosette size={220} className={styles.rosette} />
      <div className={styles.head}>
        <span className={styles.brand}>
          <span className={styles.title}>خواطر</span>
          <span className={styles.badge}>جديد</span>
        </span>
        {today !== null && today > 0 && <span className={styles.count}>{khawaterCount(today)} النهارده</span>}
      </div>

      {daily && (
        <>
          <p className={styles.label}>آية اليوم · {rangeLabel(daily.range)}</p>
          {daily.ayat.verses.length > 0 && <AyahText verses={daily.ayat.verses} className={styles.ayah} />}
          {track && <HomeListen track={track} reciter={daily.reciter.name} />}
        </>
      )}

      <Link className={styles.cta} href="/khawater" transitionTypes={["nav-forward"]}>
        اقرئي خواطر الصُحبة ←
      </Link>
    </section>
  );
}
