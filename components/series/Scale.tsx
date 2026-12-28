"use client";

import { useState, type CSSProperties } from "react";
import styles from "./KnowYourself.module.css";

const LIMIT = 3;

/** What the lesson says happens to the person, step by step in each direction. */
const effects: Record<number, { title: string; text: string }> = {
  [-3]: { title: "ضعفت الروح وتاهت", text: "وحُجب الإنسان عن مشاعره العلوية." },
  [-2]: { title: "انشغل بأحاديث الدنيا", text: "فاستغنى بها عن كتاب ربه." },
  [-1]: { title: "رجحت كفة الجسد", text: "ميلٌ إلى الأرض وحب الدنيا." },
  0: { title: "الكفتان متساويتان", text: "أيهما ستغذّين أكثر؟" },
  1: { title: "رجحت كفة الروح", text: "ميلٌ إلى الخير والسمو." },
  2: { title: "ارتوت الروح", text: "بذكر الله وطاعته." },
  3: { title: "اتصلت الروح بخالقها", text: "فربح الإنسان الدنيا والآخرة معًا." },
};

const person = "M160 74c-23 0-32 16-36 46l-14 126h100l-14-126c-4-30-13-46-36-46Z";

/**
 * «الشق الذي نغذيه أكثر هو الذي ترجح كفته», to try by hand. The person carries the scale:
 * feeding the soul lights them from within, feeding only the body fills them with clay.
 * Positive leans to the soul.
 */
export function Scale() {
  const [lean, setLean] = useState(0);
  const [touched, setTouched] = useState(false);
  const effect = effects[lean] ?? effects[0]!;

  function feed(step: number) {
    setTouched(true);
    setLean((value) => Math.max(-LIMIT, Math.min(LIMIT, value + step)));
  }

  const vars = {
    "--tilt": `${lean * -5}deg`,
    "--soul": Math.max(0, lean) / LIMIT,
    "--clay": Math.max(0, -lean) / LIMIT,
  } as CSSProperties;

  return (
    <div className={styles.scale} style={vars}>
      <p className={styles.hint}>👇 اضغطي على أحد الزرين، وشوفي أثره على الإنسان</p>

      {/* The soul's pan is on the left, as in the table, so leaning to it turns the beam anticlockwise. */}
      <svg className={styles.stage} viewBox="0 0 320 262" aria-hidden="true">
        <defs>
          <radialGradient id="soul-glow">
            <stop offset="0" stopColor="#fff6d8" />
            <stop offset="0.35" stopColor="#ffdf93" stopOpacity="0.75" />
            <stop offset="1" stopColor="#ffdf93" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="soul-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe7ab" />
            <stop offset="1" stopColor="#fff8e4" />
          </linearGradient>
          <linearGradient id="clay-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8b8068" />
            <stop offset="1" stopColor="#b79a7a" />
          </linearGradient>
          <clipPath id="person-shape">
            <circle cx="160" cy="54" r="16" />
            <path d={person} />
          </clipPath>
        </defs>
        <rect width="320" height="262" fill="#ece6cf" />
        <rect className={styles.soulSky} width="320" height="262" fill="url(#soul-sky)" />
        <rect className={styles.claySky} width="320" height="262" fill="url(#clay-sky)" />

        <g className={styles.person}>
          <circle className={styles.aura} cx="160" cy="112" r="62" fill="url(#soul-glow)" />
          <g className={styles.beam}>
            <path d="M46 92h228" stroke="#7a5c2c" strokeWidth="6" strokeLinecap="round" />
            <g className={styles.soulPan}>
              <path d="M46 92 20 152M46 92l26 60" stroke="#9a7538" strokeWidth="2" />
              <circle className={styles.panLight} cx="46" cy="138" r="13" fill="#ffd061" />
              <path d="M12 152h68c-4 18-18 25-34 25s-30-7-34-25Z" fill="#d9a14e" />
            </g>
            <g className={styles.bodyPan}>
              <path d="M274 92l-26 60M274 92l26 60" stroke="#9a7538" strokeWidth="2" />
              <path className={styles.panClay} d="M254 153c2-15 11-22 20-22s18 7 20 22Z" fill="#6f4526" />
              <path d="M240 152h68c-4 18-18 25-34 25s-30-7-34-25Z" fill="#a9743f" />
            </g>
          </g>
          <g clipPath="url(#person-shape)">
            <rect x="100" y="30" width="120" height="220" fill="#4c5c2b" />
            <rect className={styles.clay} x="100" y="36" width="120" height="214" fill="#6f4526" />
            <circle className={styles.innerLight} cx="160" cy="112" r="62" fill="url(#soul-glow)" />
          </g>
          <circle className={styles.heart} cx="160" cy="112" r="7" fill="#ffe9b0" />
        </g>
        <path d="M0 236q80-8 160 0t160 0v26H0Z" fill="#8a5a3a" />
      </svg>

      <div className={styles.verdict} aria-live="polite">
        <strong>{effect.title}</strong>
        <span>{effect.text}</span>
      </div>

      <div className={styles.feeders} data-touched={touched}>
        <button type="button" className={styles.feedBody} onClick={() => feed(-1)} disabled={lean === -LIMIT}>
          <span aria-hidden="true">🍞</span> غذّي الجسد
        </button>
        <button type="button" className={styles.feedSoul} onClick={() => feed(1)} disabled={lean === LIMIT}>
          <span aria-hidden="true">✨</span> غذّي الروح
        </button>
      </div>
    </div>
  );
}
