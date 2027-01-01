"use client";

import { useState, type CSSProperties } from "react";
import styles from "./Garden.module.css";

/** Where each weed stands, as a percentage of the width, and its size. */
const weeds = [
  { left: 17, size: 1 },
  { left: 39, size: 0.82 },
  { left: 62, size: 0.9 },
  { left: 84, size: 1.05 },
] as const;
const stalks = [
  [112, 0.84, -5],
  [146, 1, -2],
  [180, 1.1, 0],
  [214, 0.97, 3],
  [248, 0.86, 6],
] as const;
const FULL = weeds.length;
const grown = [0, 0.42, 0.62, 0.82, 1];
/** As far as a planted stalk gets while the weeds hold it. */
const STUNTED = 0.2;

function describe(planted: number, cleared: number): string {
  if (planted === FULL && cleared === FULL) return "طَهُرت الأرض فنما الزرع: تطهير ونماء، وهذه هي التزكية.";
  if (planted === 0 && cleared === 0) return "أرض فيها دغل. بماذا ستبدئين؟";
  if (planted === 0) {
    return cleared === FULL
      ? "طَهُرت الأرض، وهذه البداية. الغاية أن ينبت فيها الخير."
      : "التخلية تسبق: تُطهَّر الأرض أولًا.";
  }
  if (planted > cleared) return "نبت الزرع، لكنه لا يزكو حتى يُزال عنه الدغل.";
  return cleared === FULL ? "الأرض طاهرة، والخير ينمو. زيديها." : "كلما زال الدغل نما الخير.";
}

/** «الزرع لا يزكو حتى يُزال عنه الدغل»: good deeds are planted any time, but grow only as weeds go. */
export function Garden() {
  const [pulled, setPulled] = useState<readonly number[]>([]);
  const [planted, setPlanted] = useState(0);
  const cleared = pulled.length;
  const growth = planted === 0 ? 0 : Math.max(STUNTED, grown[Math.min(planted, cleared)] ?? 0);

  function restart() {
    setPulled([]);
    setPlanted(0);
  }

  return (
    <div className={styles.garden} style={{ "--growth": growth, "--clear": cleared / FULL } as CSSProperties}>
      <div className={styles.plot}>
        <svg className={styles.field} viewBox="0 0 360 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <circle className={styles.fieldSun} cx="180" cy="120" r="92" fill="#fff3c9" />
          <path d="M0 206q90-14 180-4t180-4v62H0Z" fill="#7b5437" />
          <path d="M0 228q90-10 180 0t180-2v34H0Z" fill="#5f3f29" />
          {stalks.map(([x, size, lean], index) => (
            <g key={x} transform={`translate(${x} 212) rotate(${lean}) scale(${size})`}>
              <g className={styles.stalk} style={{ transitionDelay: `${index * 70}ms` }}>
                <path d="M0 0Q3-60 0-118" fill="none" stroke="#6f7f33" strokeWidth="4" strokeLinecap="round" />
                <path d="M1-34q20-6 26-30-22 2-26 30ZM1-58q-20-6-26-30 22 2 26 30Z" fill="#8b9a45" />
                <g className={styles.grain} fill="#e5a93f">
                  <ellipse cy="-160" rx="5" ry="10" />
                  {[-146, -133, -120].map((y) => (
                    <g key={y}>
                      <ellipse cx="6" cy={y} rx="4.5" ry="9" transform={`rotate(24 6 ${y})`} />
                      <ellipse cx="-6" cy={y} rx="4.5" ry="9" transform={`rotate(-24 -6 ${y})`} />
                    </g>
                  ))}
                </g>
              </g>
            </g>
          ))}
        </svg>
        {weeds.map(({ left, size }, index) => (
          <button
            key={left}
            type="button"
            className={styles.weed}
            style={{ left: `${left}%`, "--size": size } as CSSProperties}
            disabled={pulled.includes(index)}
            aria-label="أزيلي الدغل"
            onClick={() => setPulled((done) => (done.includes(index) ? done : [...done, index]))}
          >
            <svg viewBox="0 0 80 100" aria-hidden="true">
              <g fill="none" stroke="#33391f" strokeWidth="5" strokeLinecap="round">
                <path d="M40 98C38 70 20 62 14 32M40 98C42 66 62 60 66 26M40 98C36 62 46 44 38 10M39 66C26 58 12 64 5 54M42 62C56 52 68 58 76 48" />
                <path
                  d="m14 32-9-5m11 15 9-8m41-8 9-4m-12 16-10-7M38 10l-8 8m9 8 10-5m-9 20-10-5M22 58l-2-10m38 6 3-10"
                  strokeWidth="3.5"
                />
              </g>
            </svg>
          </button>
        ))}
      </div>
      <p className={styles.verdict} aria-live="polite">
        {describe(planted, cleared)}
      </p>
      <p className={styles.hint}>👆 اضغطي على الدغل لتُزيليه، وعلى الزر لتزرعي</p>
      <div className={styles.actions}>
        <button type="button" className={styles.plant} onClick={() => setPlanted((count) => Math.min(FULL, count + 1))} disabled={planted === FULL}>
          <span aria-hidden="true">🌱</span> ازرعي طاعة
        </button>
        <button type="button" className={styles.restart} onClick={restart} disabled={planted + cleared === 0}>
          من جديد
        </button>
      </div>
    </div>
  );
}
