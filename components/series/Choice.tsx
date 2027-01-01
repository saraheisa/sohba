"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import styles from "./Choice.module.css";

const STEP = 10;
const keys: Record<string, (height: number) => number> = {
  ArrowUp: (height) => height + STEP,
  ArrowRight: (height) => height + STEP,
  ArrowDown: (height) => height - STEP,
  ArrowLeft: (height) => height - STEP,
  PageUp: (height) => height + STEP * 4,
  PageDown: (height) => height - STEP * 4,
  Home: () => -100,
  End: () => 100,
};

function describe(height: number): string {
  if (height > 15) return "الطاعة تُعلي النفس";
  if (height < -15) return "المعصية تصغّر النفس وتُخفيها";
  return "النفس بين الطريقين، والعبد يختار";
}

/**
 * «التزكية ترفع، والتدسية تهبط»: the nafs is a light the reader lifts into the sky or buries in
 * the ground. Height runs from -100, buried, to 100, risen.
 */
export function Choice() {
  const [height, setHeight] = useState(0);
  const [touched, setTouched] = useState(false);
  const rail = useRef<HTMLDivElement>(null);
  /** Where the finger took hold, so the light doesn't jump to it. */
  const grip = useRef<number | null>(null);

  function move(next: number) {
    setTouched(true);
    setHeight(Math.round(Math.max(-100, Math.min(100, next))));
  }

  function heightAt(event: PointerEvent): number {
    const box = rail.current!.getBoundingClientRect();
    return 100 - ((event.clientY - box.top) / box.height) * 200;
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    grip.current = height - heightAt(event);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (grip.current !== null) move(heightAt(event) + grip.current);
  }

  function release() {
    grip.current = null;
  }

  function onKeyDown(event: KeyboardEvent) {
    const next = keys[event.key];
    if (!next) return;
    event.preventDefault();
    move(next(height));
  }

  const vars = {
    "--height": height / 100,
    "--up": Math.max(0, height) / 100,
    "--down": Math.max(0, -height) / 100,
    "--dark": 0.5 - height / 200,
  } as CSSProperties;

  return (
    <div className={styles.stage} style={vars} data-touched={touched}>
      <i className={styles.morning} />
      <div className={styles.soil}>
        <i className={styles.depth} />
      </div>

      <div className={`${styles.way} ${styles.risen}`}>
        <q>قَدْ أَفْلَحَ مَن زَكَّاهَا ۝٩</q>
        <p>الفلاح في التزكية</p>
      </div>
      <div className={`${styles.way} ${styles.buried}`}>
        <q>وَقَدْ خَابَ مَن دَسَّاهَا ۝١٠</q>
        <p>والخيبة في التدسية</p>
      </div>

      <div ref={rail} className={styles.rail}>
        <div
          className={styles.handle}
          role="slider"
          tabIndex={0}
          aria-label="النفس بين التزكية والتدسية"
          aria-orientation="vertical"
          aria-valuemin={-100}
          aria-valuemax={100}
          aria-valuenow={height}
          aria-valuetext={describe(height)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={release}
          onPointerCancel={release}
          onKeyDown={onKeyDown}
        >
          <span className={styles.orb} />
        </div>
      </div>
      <p className={styles.verdict} aria-hidden="true">
        {touched ? describe(height) : "👆 اسحبي النفس إلى أعلى أو إلى أسفل 👇"}
      </p>
    </div>
  );
}
