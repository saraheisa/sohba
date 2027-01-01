/** Fifteen rays, one for each ayah of سورة الشمس. Drawn in the current text colour. */
const COUNT = 15;

export function SunRays({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="-100 -100 200 200" aria-hidden="true">
      {Array.from({ length: COUNT }, (_, index) => (
        <g key={index} transform={`rotate(${(index * 360) / COUNT})`}>
          <path d="M-1.5-37 0-94 1.5-37Z" fill="currentColor" />
          <path d="M-.5-37 0-62 .5-37Z" transform={`rotate(${180 / COUNT})`} fill="currentColor" opacity="0.7" />
        </g>
      ))}
    </svg>
  );
}
