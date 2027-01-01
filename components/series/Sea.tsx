import styles from "./KnowYourself.module.css";

/** Sharp crests with round troughs, like wind-blown water. */
function storm(offset: number, width: number, crest: number, trough: number): string {
  let path = `M${offset} ${crest}`;
  for (let x = offset; x < 300; x += width) path += `Q${x + width * 0.6} ${trough * 2 - crest} ${x + width} ${crest}`;
  return `${path}V130H${offset}Z`;
}

function swell(offset: number, width: number, level: number, height: number): string {
  let path = `M${offset} ${level}`;
  for (let x = offset; x < 300; x += width) path += `q${width / 4} ${-height} ${width / 2} 0t${width / 2} 0`;
  return `${path}V130H${offset}Z`;
}

const seas = {
  storm: { back: storm(-40, 74, 46, 80), front: storm(-64, 92, 74, 98), light: 0.15, tilt: -17, y: 30 },
  swell: { back: swell(-30, 110, 74, 16), front: swell(-70, 130, 92, 16), light: 0.55, tilt: -6, y: 28 },
  calm: { back: swell(0, 300, 78, 3), front: swell(-100, 400, 92, 4), light: 1, tilt: 0, y: 27 },
} as const;

export function LittleShip() {
  return (
    <>
      <path d="M27 42 25 14" stroke="#8a5f38" strokeWidth="2" />
      <path d="M12 34 42 0c6 12 6 26 2 38-10-4-21-5-32-4Z" fill="#f8ecd2" />
      <path d="M0 41c18 5 42 5 62-2-4 14-12 18-22 18H20C10 57 4 51 0 41Z" fill="#a9743f" />
    </>
  );
}

/** The same ship and light in three seas, one for each state of the nafs. */
export function Sea({ state }: { state: keyof typeof seas }) {
  const sea = seas[state];
  return (
    <svg className={styles.sea} viewBox="0 0 300 130" preserveAspectRatio="xMidYMid slice" data-state={state} aria-hidden="true">
      <circle cx="218" cy="34" r="29" fill="#ffe09a" opacity={sea.light * 0.35} />
      <circle cx="218" cy="34" r="16" fill="#ffe9b8" opacity={Math.max(sea.light, 0.35)} />
      {state !== "calm" && (
        <path
          d="M174 48c-2-14 14-20 24-12 6-14 30-12 32 2 14-4 24 8 16 18h-64c-6 0-8-4-8-8Z"
          fill={state === "storm" ? "#39402c" : "#6f7550"}
          opacity={state === "storm" ? 1 : 0.8}
        />
      )}
      <path className={styles.waterBack} d={sea.back} />
      {state === "calm" && <path d="M202 85h32M194 91h48" stroke="#ffe09a" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />}
      <g transform={`translate(66 ${sea.y}) rotate(${sea.tilt} 36 50) scale(1.2)`}>
        <LittleShip />
      </g>
      <path className={styles.water} d={sea.front} />
      {state === "calm" && <path d="M206 104h26" stroke="#ffe09a" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />}
    </svg>
  );
}
