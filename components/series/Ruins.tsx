"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./Ruins.module.css";

/** Rock-cut house fronts: [left, width, height]. */
const fronts = [
  [0, 96, 120], [88, 128, 176], [206, 92, 138], [288, 158, 182], [436, 104, 150], [530, 136, 170], [656, 88, 128], [734, 90, 164],
] as const;

/** A stepped crown above a plain front, as in the carved houses of الحِجر. */
function front(left: number, width: number, height: number): string {
  const step = width / 10;
  const top = 220 - height;
  const stairs = `h${step}v-9h${step}v-9h${step}v-9h${step}v-9`;
  const down = `h${step}v9h${step}v9h${step}v9h${step}v9`;
  return `M${left} 220V${top}${stairs}h${step * 2}${down}V220Z`;
}

/** «فَسَوَّاهَا»: the houses stand until the reader reaches the verse, then the ground is level. */
export function Ruins() {
  const box = useRef<HTMLDivElement>(null);
  const [level, setLevel] = useState(false);

  useEffect(() => {
    if (!box.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setLevel(true);
        observer.disconnect();
      },
      { rootMargin: "0px 0px -42% 0px", threshold: 1 },
    );
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={styles.ruins} data-level={level} aria-hidden="true">
      <svg viewBox="0 0 824 220" preserveAspectRatio="xMidYMax slice">
        {fronts.map(([left, width, height], index) => (
          <g key={left} className={styles.front} style={{ transitionDelay: `${(index * 5) % 7 * 70}ms` }}>
            <path d={front(left, width, height)} fill={index % 2 ? "#a65f3c" : "#8b4b30"} />
            <path d={`M${left} ${220 - height + 12}h${width}`} stroke="#5d2f1f" strokeWidth="4" />
            <path d={`M${left + width / 2 - 13} 220v-52h26v52Z`} fill="#2a1310" />
          </g>
        ))}
      </svg>
      <i className={styles.dust} />
      {/* Marks the line whose arrival brings the houses down. */}
      <div ref={box} className={styles.line} />
    </div>
  );
}
