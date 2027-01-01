"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { LittleShip } from "@/components/series/Sea";
import { SunRays } from "@/components/series/SunRays";
import styles from "./Oaths.module.css";

const verses = [
  { ayah: "وَالشَّمْسِ وَضُحَاهَا ۝١", note: "الشمس" },
  { ayah: "وَالْقَمَرِ إِذَا تَلَاهَا ۝٢", note: "ويقابلها القمر" },
  { ayah: "وَالنَّهَارِ إِذَا جَلَّاهَا ۝٣", note: "النهار" },
  { ayah: "وَاللَّيْلِ إِذَا يَغْشَاهَا ۝٤", note: "ويقابله الليل، وبينهما تعاقب" },
  { ayah: "وَالسَّمَاءِ وَمَا بَنَاهَا ۝٥", note: "السماء" },
  { ayah: "وَالْأَرْضِ وَمَا طَحَاهَا ۝٦", note: "وتقابلها الأرض" },
  { ayah: "وَنَفْسٍ وَمَا سَوَّاهَا ۝٧", note: "الكون قائم على التقابل، والنفس كذلك" },
  { ayah: "فَأَلْهَمَهَا فُجُورَهَا وَتَقْوَاهَا ۝٨", note: "النفس ركيزة حياتي، وفيها القابلية للطريقين" },
] as const;

/**
 * The sky at each verse. Sun and moon are degrees on one wheel whose axle is on the horizon
 * (0 is the right edge, 90 overhead) and only ever turn forwards. `merge` brings them together
 * into the nafs, and `dark` is the share of it in shadow. The rest are opacities, except
 * `horizon`, a percentage of the height.
 */
const frames = [
  { sun: 42, moon: -50, horizon: 58, dawn: 1, day: 0, dusk: 0, stars: 0.15, dome: 0, land: 0, merge: 0, dark: 0 },
  { sun: 161, moon: 62, horizon: 58, dawn: 0, day: 0, dusk: 1, stars: 0.5, dome: 0, land: 0, merge: 0, dark: 0 },
  { sun: 450, moon: 215, horizon: 58, dawn: 0, day: 1, dusk: 0, stars: 0, dome: 0, land: 0, merge: 0, dark: 0 },
  { sun: 600, moon: 412, horizon: 58, dawn: 0, day: 0, dusk: 0, stars: 0.8, dome: 0, land: 0, merge: 0, dark: 0 },
  { sun: 640, moon: 480, horizon: 64, dawn: 0, day: 0, dusk: 0, stars: 1, dome: 1, land: 0, merge: 0, dark: 0 },
  { sun: 748, moon: 512, horizon: 50, dawn: 0.75, day: 0, dusk: 0, stars: 0.2, dome: 0, land: 1, merge: 0, dark: 0 },
  { sun: 765, moon: 495, horizon: 60, dawn: 0, day: 0, dusk: 0, stars: 0.5, dome: 0, land: 1, merge: 1, dark: 0 },
  { sun: 765, moon: 495, horizon: 60, dawn: 0, day: 0, dusk: 0, stars: 0.5, dome: 0, land: 1, merge: 1, dark: 0.5 },
] as const;

type Sky = Record<keyof (typeof frames)[number], number>;

const LAST = frames.length - 1;
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => value * value * (3 - 2 * value);

/** Each verse holds still for a while, then the sky turns to the next one. */
function settle(scroll: number): number {
  const verse = Math.min(Math.floor(scroll), LAST);
  return verse + ease(clamp((scroll - verse - 0.25) / 0.6));
}

function skyAt(position: number): Record<`--${string}`, string> {
  const index = Math.min(Math.floor(position), LAST - 1);
  const from: Sky = frames[index]!;
  const to: Sky = frames[index + 1]!;
  const at = (key: keyof Sky) => from[key] + (to[key] - from[key]) * (position - index);

  const merge = at("merge");
  const horizon = at("horizon");
  const vars: Record<`--${string}`, string> = {
    "--at": position.toFixed(3),
    "--horizon": horizon.toFixed(2),
    "--merge": merge.toFixed(3),
    "--dark": at("dark").toFixed(3),
    // Only the last moment of the meeting turns two lights into one.
    "--nafs": ease(clamp((merge - 0.72) / 0.28)).toFixed(3),
  };
  for (const key of ["dawn", "day", "dusk", "stars", "dome", "land"] as const) vars[`--${key}`] = at(key).toFixed(3);
  for (const key of ["sun", "moon"] as const) {
    const angle = (at(key) * Math.PI) / 180;
    // From the wheel (40% of the height tall) to the middle of the sky.
    vars[`--${key}-x`] = (Math.cos(angle) * (1 - merge)).toFixed(4);
    vars[`--${key}-y`] = ((horizon - Math.sin(angle) * 40) * (1 - merge) + 30 * merge).toFixed(3);
    vars[`--${key}-up`] = (clamp(Math.sin(angle) * 3) * (1 - merge)).toFixed(3);
  }
  return vars;
}

/** Scattered without rows, and the same on the server and in the browser. */
const stars = Array.from({ length: 54 }, (_, index) => ({
  left: (index * 61.803) % 100,
  top: ((index * index * 7.13 + index * 23.7) % 60) + 1,
  size: 1.2 + ((index * index) % 7) * 0.35,
}));

/**
 * «أطول قسم في القرآن»: scrolling turns the sky through the things sworn by, one opposite after
 * the other, until the sun and the moon meet and become the nafs, half light and half dark.
 */
export function Oaths() {
  const track = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trackBox = track.current;
    const sceneBox = scene.current;
    if (!trackBox || !sceneBox) return;

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let shown: number | null = null;

    const draw = () => {
      frame = 0;
      const box = trackBox.getBoundingClientRect();
      const goal = clamp(-box.top / (box.height - sceneBox.offsetHeight)) * LAST;
      // Follow the scroll a little behind it, so a mouse wheel's steps don't show.
      const gap = shown === null ? 0 : goal - shown;
      const follow = shown !== null && !calm.matches && Math.abs(gap) > 0.002;
      shown = follow ? shown! + gap * 0.16 : goal;
      for (const [name, value] of Object.entries(skyAt(settle(shown)))) sceneBox.style.setProperty(name, value);
      if (follow) frame = requestAnimationFrame(draw);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    queue();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);

  return (
    <div ref={track} className={styles.track} style={{ "--verses": verses.length } as CSSProperties}>
      <div ref={scene} className={styles.scene} style={skyAt(0) as CSSProperties}>
        <div className={styles.sky} aria-hidden="true">
          <i className={styles.dusk} />
          <i className={styles.dawn} />
          <i className={styles.day} />
          <div className={styles.stars}>
            {stars.map(({ left, top, size }) => (
              <i key={left} style={{ left: `${left.toFixed(1)}%`, top: `${top.toFixed(1)}%`, width: size, height: size }} />
            ))}
          </div>
          <svg className={styles.dome} viewBox="-500 -500 1000 500" preserveAspectRatio="xMidYMax slice">
            <g fill="none" stroke="#ffe3a0" strokeWidth="1.2">
              {[120, 200, 290, 390, 495].map((radius) => (
                <circle key={radius} r={radius} />
              ))}
              {[0, 30, 60, 90, 120, 150, 180].map((angle) => (
                <path key={angle} d="M-120 0h-375M-120 0-200-54-290 0-390-104-495 0M-200 54-120 0M-290 0-200-54-200 54ZM-390 104-290 0" transform={`rotate(${angle})`} />
              ))}
            </g>
          </svg>
          <div className={styles.moon}>
            <svg viewBox="0 0 100 100">
              <path d="M62 6a45 45 0 1 0 32 58A38 38 0 1 1 62 6Z" fill="#f4efdc" />
            </svg>
          </div>
          <div className={styles.sun}>
            <SunRays className={styles.rays} />
          </div>
          <div className={styles.nafs}>
            <span className={styles.orb} />
          </div>
          <div className={styles.ground}>
            <i className={styles.daySea} />
            <i className={styles.sunPath} />
            <i className={styles.moonPath} />
            <svg className={styles.ship} viewBox="0 0 62 58">
              <LittleShip />
            </svg>
            <svg className={styles.land} viewBox="0 0 800 400" preserveAspectRatio="none">
              <path d="M0 34C130-6 260 4 400 30S680 62 800 16V400H0Z" fill="#6b4a33" />
              <path d="M0 84C160 44 300 96 470 78S700 40 800 74V400H0Z" fill="#4d3526" />
              <path d="M0 140C200 104 380 150 540 130S720 110 800 132V400H0Z" fill="#2b2320" />
            </svg>
          </div>
        </div>
        <ol className={styles.verses}>
          {verses.map(({ ayah, note }, index) => (
            <li key={ayah} style={{ "--verse": index } as CSSProperties}>
              <q>{ayah}</q>
              <p>{note}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
