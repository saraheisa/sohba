/** The lantern. `lit={false}` is the locked door; lit, it glows (and flickers, gently). */
export function LanternIllustration({ lit = true, className }: { lit?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 220 180"
      role="img"
      aria-label={lit ? "فانوس منوّر وسط نجوم" : "فانوس مطفي"}
      className={className}
      data-lit={lit ? "true" : "false"}
    >
      <ellipse cx="110" cy="162" rx="62" ry="8" fill="#ead9b4" />
      {lit && <circle cx="110" cy="94" r="54" fill="#f6d48a" opacity="0.28" className="lantern-glow" />}
      <path d="M42 48c8-18 28-22 36-8" fill="none" stroke="#d9a14e" strokeWidth="2" />
      <circle cx="48" cy="36" r="3" fill="#d9a14e" />
      <circle cx="176" cy="42" r="2.5" fill="#d9a14e" />
      <circle cx="158" cy="28" r="1.8" fill="#3f5424" />
      <path d="M168 54c10 2 16 12 12 22-12-2-20-12-18-22 2-1 4-1 6 0Z" fill="#c5d5a4" />
      <path d="M96 38c0-10 28-10 28 0" fill="none" stroke="#3f5424" strokeWidth="4" />
      <rect x="78" y="42" width="64" height="14" rx="7" fill="#3f5424" />
      <path d="M84 56h52l8 78H76l8-78Z" fill="#fff8ea" stroke="#d9a14e" strokeWidth="3" />
      <path d="M92 70h36v48H92z" fill={lit ? "#f6d48a" : "#e9e1cf"} opacity="0.85" />
      <circle cx="110" cy="94" r="12" fill={lit ? "#fff3cc" : "#f3eee2"} />
      {lit && <path d="M110 82c6 8 6 16 0 24-6-8-6-16 0-24Z" fill="#e8b15a" className="lantern-flame" />}
      <rect x="74" y="132" width="72" height="12" rx="6" fill="#3f5424" />
      <path d="M70 150c18 10 62 10 80 0" fill="none" stroke="#d9a14e" strokeWidth="2" />
    </svg>
  );
}
