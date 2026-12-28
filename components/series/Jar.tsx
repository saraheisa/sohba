"use client";

import { useRef, useState, type CSSProperties } from "react";
import styles from "./KnowYourself.module.css";

/** Both lists come from the lesson. Each has as many items as the jar has places, so either can fill it alone. */
const fillers: readonly string[] = ["الشهوات", "الملهيات", "أحاديث الدنيا", "أفكار زائفة"];
const foods: readonly string[] = ["التقوى", "الصلاة", "الذكر", "القرب من الله"];

/** The jar's four places, bottom ones first. The label sits on the first circle: [x, y, radius]. */
const places = [
  [[196, 194, 27], [152, 234, 21]],
  [[66, 198, 27], [108, 236, 21]],
  [[72, 98, 27], [48, 148, 21]],
  [[180, 90, 27], [124, 70, 21], [212, 142, 21]],
] as const;

type Slots = readonly (string | null)[];

const emptyJar: Slots = places.map(() => null);
const digits = new Intl.NumberFormat("ar-EG");
const capacity = digits.format(places.length);

function describe(fed: number, filled: number): string {
  const full = fed + filled === places.length;
  if (fed === places.length) return "امتلأت الروح بالغذاء الموافق لطبيعتها التي فُطرت عليها.";
  if (fed === 0 && filled === 0) return "الوعاء فارغ، والروح جائعة. بماذا ستملئينه؟";
  if (fed === 0) return full ? "امتلأ الوعاء، والروح ما زالت جائعة!" : "الوعاء يمتلئ، والروح كما هي.";
  if (filled === 0) return "وصل النور إلى الروح. زيديها من غذائها.";
  return full
    ? "امتلأ الوعاء، وما يشغل الروح أخذ مكان غذائها."
    : "وصل النور إلى الروح، لكن ما يشغلها يزاحم غذاءها.";
}

function noRoomFor(name: string, filled: number): string {
  if (foods.includes(name)) return `لا مكان لـ«${name}». أخرجي أولًا شيئًا مما يشغل الروح.`;
  return filled === 0
    ? `الروح ممتلئة بغذائها، فلا مكان لـ«${name}» إلا إذا أخرجتِ شيئًا من غذائها.`
    : `الوعاء ممتلئ، ولا مكان لـ«${name}». أخرجي شيئًا أولًا.`;
}

/**
 * «قد تُغمر بالشهوات والملهيات وتبقى جائعة»: the jar holds only so much, so whatever goes in
 * takes the place of something else, and it can be full while its heart stays empty.
 */
export function Jar() {
  const [slots, setSlots] = useState<Slots>(emptyJar);
  /** The last thing that did not fit; cleared by any change to the jar. */
  const [refused, setRefused] = useState<string | null>(null);
  const jarRef = useRef<SVGSVGElement>(null);

  const fed = foods.filter((name) => slots.includes(name)).length;
  const filled = fillers.filter((name) => slots.includes(name)).length;
  const full = fed + filled === places.length;

  function toggle(name: string) {
    const index = slots.indexOf(slots.includes(name) ? name : null);
    if (index === -1) {
      setRefused(name);
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        jarRef.current?.animate(
          { transform: ["none", "rotate(-3deg)", "rotate(3deg)", "rotate(-2deg)", "none"] },
          { duration: 380, easing: "ease-in-out" },
        );
      }
      return;
    }
    setSlots(slots.map((item, place) => (place !== index ? item : item === name ? null : name)));
    setRefused(null);
  }

  function empty() {
    setSlots(emptyJar);
    setRefused(null);
  }

  /** Enough light behind the word to need dark text. */
  const lit = fed >= 3;
  const heart = fed === 0 ? "جائعة" : fed < places.length ? "تتغذّى" : "مطمئنة";

  const chip = (name: string, className?: string) => {
    const inside = slots.includes(name);
    // aria-disabled rather than disabled: a press still explains why there is no room.
    return (
      <button
        key={name}
        type="button"
        className={className}
        aria-pressed={inside}
        aria-disabled={full && !inside}
        onClick={() => toggle(name)}
      >
        <span aria-hidden="true">{inside ? "✕" : "+"}</span> {name}
      </button>
    );
  };

  return (
    <div className={styles.jarPlay} style={{ "--fed": fed / places.length } as CSSProperties}>
      <p className={styles.hint}>👇 اضغطي على الكلمة لتضعيها في الوعاء، ومرة أخرى لتُخرجيها. الوعاء يسع {capacity} فقط.</p>
      <svg ref={jarRef} className={styles.jar} viewBox="0 0 260 280" aria-hidden="true">
        <defs>
          <radialGradient id="jar-light">
            <stop offset="0" stopColor="#fff3cf" />
            <stop offset="0.45" stopColor="#ffd98a" />
            <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path
          d="M84 20h92v24c44 20 62 54 62 104 0 66-34 112-108 112S22 214 22 148C22 98 40 64 84 44Z"
          fill="#2e3c1c"
          stroke="#a9a57c"
          strokeWidth="3"
        />
        <circle className={styles.jarLight} cx="130" cy="152" r="104" fill="url(#jar-light)" />
        {slots.map((name, place) => {
          const circles = places[place];
          if (!name || !circles) return null;
          const [x, y] = circles[0];
          const [first, ...rest] = name.split(" ");
          return (
            <g key={name} className={styles.pebbles} data-food={foods.includes(name)}>
              {circles.map(([cx, cy, r]) => (
                <circle key={cx} cx={cx} cy={cy} r={r} />
              ))}
              <text x={x} y={rest.length ? y - 2 : y + 4} fontSize="12.5" fontWeight="700" textAnchor="middle">
                {first}
                {rest.length > 0 && (
                  <tspan x={x} dy="15">
                    {rest.join(" ")}
                  </tspan>
                )}
              </text>
            </g>
          );
        })}
        <circle
          className={styles.jarHeart}
          data-lit={lit}
          cx="130"
          cy="152"
          r="48"
          stroke="#ffd98a"
          strokeWidth="2.5"
          strokeDasharray="3 8"
          strokeLinecap="round"
        />
        <text className={styles.jarWord} data-lit={lit} x="130" y="158" fontSize="19" fontWeight="700" textAnchor="middle">
          {heart}
        </text>
      </svg>
      <p className={styles.jarCount}>
        في الوعاء {digits.format(fed + filled)} من {capacity}
      </p>
      <p className={styles.jarVerdict} data-refused={refused !== null} aria-live="polite">
        {refused ? noRoomFor(refused, filled) : describe(fed, filled)}
      </p>
      <div className={styles.chips} role="group" aria-label="ما يملأ الوعاء ولا يغذّي الروح">
        {fillers.map((name) => chip(name))}
      </div>
      <div className={styles.chips} role="group" aria-label="غذاء الروح">
        {foods.map((name) => chip(name, styles.foodChip))}
      </div>
      <button type="button" className={styles.emptyJar} onClick={empty} disabled={fed + filled === 0}>
        أفرغي الوعاء
      </button>
    </div>
  );
}
