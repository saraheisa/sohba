import { SunRays } from "@/components/series/SunRays";
import styles from "./ShipScene.module.css";

/** One seamless strip of waves: an even number of periods, drawn at double width and slid by half. */
function wave(height: number, periods: number): string {
  const step = 2400 / periods / 2;
  const crest = Array.from({ length: periods * 2 }, (_, i) => `q${step / 2} ${i % 2 ? height : -height} ${step} 0`).join("");
  return `M0 ${height}${crest}V200H0Z`;
}

const stars = [
  [6, 14, 1.4], [14, 38, 1], [21, 9, 1.1], [29, 27, 0.9], [36, 12, 1.5], [43, 33, 1], [52, 8, 1],
  [58, 24, 1.3], [66, 13, 0.9], [72, 36, 1.2], [79, 7, 1.4], [85, 26, 1], [92, 15, 1.2], [96, 40, 0.9],
] as const;

/** The body is the ship and the soul is its pilot, so the light at the helm is what lights the sea. At dawn, the sun rises behind it. */
export function ShipScene({ dawn = false }: { dawn?: boolean }) {
  return (
    <div className={styles.scene} data-dawn={dawn} aria-hidden="true">
      {stars.map(([x, y, size], index) => (
        <i
          key={x}
          className={styles.star}
          style={{ left: `${x}%`, top: `${y}%`, width: size * 2, height: size * 2, animationDelay: `${index * -0.7}s` }}
        />
      ))}
      {dawn && (
        <div className={styles.sun}>
          <SunRays className={styles.rays} />
        </div>
      )}
      <svg className={`${styles.wave} ${styles.far}`} viewBox="0 0 2400 200" preserveAspectRatio="none">
        <path d={wave(12, 12)} />
      </svg>
      <div className={styles.vessel}>
        <span className={styles.glow} />
        <svg className={styles.ship} viewBox="0 0 300 250">
          <path d="M76 154 206 14" stroke="#e7c78d" strokeWidth="4" strokeLinecap="round" />
          <path d="M150 196 140 78" stroke="#8a5f38" strokeWidth="6" strokeLinecap="round" />
          <path d="M80 154 206 20c24 54 24 108 4 152-42-16-86-22-130-18Z" fill="#f8ecd2" />
          <path d="M206 20c24 54 24 108 4 152-10-4-20-7-31-10 26-42 34-90 27-142Z" fill="#e3c48c" />
          <path d="M116 119c34 0 68 6 104 18M150 82c24 2 48 8 74 16" fill="none" stroke="#d0ab6d" strokeWidth="1.5" />
          <path d="M28 184c46 14 160 16 244-10-8 42-36 66-86 68h-76c-42-2-70-22-82-58Z" fill="#7a4f2c" />
          <path d="M28 184c46 14 160 16 244-10l-4 14c-80 22-184 22-236 8Z" fill="#a9743f" />
          <path d="M46 212c60 12 142 12 208-2" fill="none" stroke="#5d3a1e" strokeWidth="2" />
          <path d="M246 178v-32" stroke="#e7c78d" strokeWidth="3" strokeLinecap="round" />
          <circle cx="246" cy="138" r="9" fill="#fff6dc" />
          <circle cx="246" cy="138" r="15" fill="none" stroke="#ffe3a3" strokeWidth="1.5" opacity="0.7" />
        </svg>
      </div>
      <svg className={`${styles.wave} ${styles.mid}`} viewBox="0 0 2400 200" preserveAspectRatio="none">
        <path d={wave(16, 8)} />
      </svg>
      <svg className={`${styles.wave} ${styles.near}`} viewBox="0 0 2400 200" preserveAspectRatio="none">
        <path d={wave(20, 6)} />
      </svg>
    </div>
  );
}
