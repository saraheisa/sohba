import Link from "next/link";
import pages from "@/modules/khawater/ui/layout/pages.module.css";
import styles from "./NotFoundView.module.css";

interface Props {
  title: string;
  text: string;
  action: { href: string; label: string };
  secondary?: { href: string; label: string };
}

/** An open book with an empty page and a small lantern: nothing written here. */
function EmptyPageArt() {
  return (
    <svg className={styles.art} viewBox="0 0 240 200" role="img" aria-hidden="true">
      <ellipse cx="120" cy="178" rx="92" ry="10" fill="#efe5cf" />
      <g className={styles.book}>
        <path d="M120 58c-22-14-52-18-84-14v112c32-4 62 0 84 14z" fill="#fff" stroke="#3f5424" strokeWidth="3" strokeLinejoin="round" />
        <path d="M120 58c22-14 52-18 84-14v112c-32-4-62 0-84 14z" fill="#fff" stroke="#3f5424" strokeWidth="3" strokeLinejoin="round" />
        <path d="M120 58v112" stroke="#3f5424" strokeWidth="3" />
        <path d="M52 76c18-2 36 0 52 6M52 94c18-2 36 0 52 6M52 112c18-2 36 0 52 6" stroke="#e7dcc3" strokeWidth="3" strokeLinecap="round" />
        <path d="M150 92c6-8 18-8 22 0" stroke="#d9a14e" strokeWidth="3" strokeLinecap="round" fill="none" />
        <circle cx="161" cy="112" r="2.5" fill="#d9a14e" />
      </g>
      <g className={styles.lantern}>
        <path d="M196 14v10" stroke="#3f5424" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M188 26h16l4 8h-24z" fill="#3f5424" />
        <path d="M186 34h20v26a10 10 0 0 1-20 0z" fill="#fdf3dc" stroke="#3f5424" strokeWidth="2.5" />
        <circle className={styles.flame} cx="196" cy="48" r="5" fill="#d9a14e" />
      </g>
      <g fill="#d9a14e" className={styles.sparks}>
        <path d="M44 28l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
        <path d="M86 16l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" />
      </g>
    </svg>
  );
}

export function NotFoundView({ title, text, action, secondary }: Props) {
  return (
    <main className={pages.page} data-page-shell>
      <div className={`${pages.column} ${styles.wrap}`}>
        <EmptyPageArt />
        <h1 className={pages.heading}>{title}</h1>
        <p className={pages.muted}>{text}</p>
        <div className={styles.actions}>
          <Link className={pages.primary} href={action.href}>
            {action.label}
          </Link>
          {secondary && (
            <Link className={pages.secondary} href={secondary.href}>
              {secondary.label}
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
