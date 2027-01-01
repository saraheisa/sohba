"use client";

import { useState } from "react";
import styles from "./Ways.module.css";

const ways = [
  { title: "التفكر في خلق الله", text: "السورة بدأت بالآيات الكونية لتوقظ القلب." },
  { title: "تذكير النفس بربها", text: "الكون كله خاضع لخالقه، فلا تشذّ نفسي عنه." },
  {
    title: "استحضار الفرق بين التزكية والتدسية",
    text: "الطاعة تُعلي النفس، والمعصية تصغّرها وتُخفيها.",
  },
  { title: "الاستعانة بالله", text: "«اللهم آتِ نفسي تقواها، وزكّها أنت خير من زكّاها، أنت وليّها ومولاها»." },
  { title: "اتباع الرسل", text: "هم أطباء القلوب، والطبيب يُتَّبع علاجه." },
  { title: "استخراج خير الفطرة", text: "الخير في النفس كنز مدفون، لا ينفع حتى يُستخرج." },
  { title: "أخذ العبرة وتذكّر العاقبة", text: "وهذا ما تفعله قصة ثمود في آخر السورة." },
] as const;

const digits = new Intl.NumberFormat("ar-EG");

/** Seven ways, seven rays: each one the reader takes up lights its ray of the rising sun. */
export function Ways() {
  const [lit, setLit] = useState<readonly number[]>([]);

  function toggle(index: number) {
    setLit((rays) => (rays.includes(index) ? rays.filter((item) => item !== index) : [...rays, index]));
  }

  return (
    <div className={styles.ways}>
      <div className={styles.dial}>
        <svg viewBox="-160 -152 320 156" aria-hidden="true">
          {ways.map(({ title }, index) => (
            // From the right, in reading order.
            <g key={title} transform={`rotate(${12 + (6 - index) * 26})`}>
              <path className={styles.ray} data-lit={lit.includes(index)} d="M-72-9-146 0-72 9Z" />
            </g>
          ))}
          <path className={styles.core} data-full={lit.length === ways.length} d="M-60 0a60 60 0 0 1 120 0Z" />
          <text x="0" y="-16" textAnchor="middle" fontSize="30" fontWeight="700" fill="#4a3208">
            {digits.format(lit.length)}
          </text>
          <path d="M-160 1h320" stroke="#b9802f" strokeWidth="2" />
        </svg>
        <p aria-live="polite">
          {lit.length === ways.length ? "أشرقت الشمس كاملة" : "👇 اضغطي على طريقك لتضيئي شعاعه"}
        </p>
      </div>
      <ol className={styles.list}>
        {ways.map(({ title, text }, index) => (
          <li key={title} data-lit={lit.includes(index)}>
            <span className={styles.number} aria-hidden="true">
              {digits.format(index + 1)}
            </span>
            <div>
              <h3>
                <button type="button" aria-pressed={lit.includes(index)} onClick={() => toggle(index)}>
                  {title}
                </button>
              </h3>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
