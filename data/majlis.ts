import type { Schedule } from "@/lib/schedule";

export interface TextLink {
  label: string;
  href: string;
}

export type SessionPart =
  | { type: "text"; text: string }
  | { type: "points"; items: string[] }
  | { type: "link"; label: string; href: string };

export interface Session {
  date: string;
  title: string;
  summaryHref?: string;
  parts?: SessionPart[];
}

export interface MajlisSummary {
  slug: string;
  title: string;
  theme: string;
  joinHref: string;
  schedule: Schedule;
  archiveLabel?: string;
}

export interface SeriesLesson {
  date: string;
  title: string;
  summary: string;
  href: string;
}

/** A set of lessons with their own illustrated pages. */
export interface Series {
  title: string;
  source: string;
  lessons: SeriesLesson[];
}

export interface MajlisDetail {
  host: string;
  place?: string;
  about?: string[];
  links?: TextLink[];
  audience?: string;
  joinLabel?: string;
  sessionsHeading?: string;
  sessionsOrder?: "newest" | "oldest";
  sessions: Session[];
  series?: Series;
}

export interface Majlis extends MajlisSummary, MajlisDetail {}

export const shadiaHost =
  "في ضيافة صديقتنا شادية، داعية إسلامية وحاصلة على ماجستير في الدراسات الإسلامية";

const meetHref = "https://meet.google.com/jrg-oaos-vtd";
const zoomHref =
  "https://us05web.zoom.us/j/6964907339?pwd=D5Ion72b2b900VBNHtC7IdZ7S8b7lN.1";

export const majlisCatalog: MajlisSummary[] = [
  {
    slug: "monday",
    title: "مجلس الاثنين",
    theme: "تفسير – تدبر – نقاش",
    joinHref: meetHref,
    schedule: { day: 1, time: "21:00" },
  },
  {
    slug: "tuesday",
    title: "دورة الثلاثاء",
    theme: "أسرار السعادة والاستقرار الزوجي",
    joinHref: "https://meet.google.com/zmx-bdwu-wsn",
    schedule: { day: 2, time: "20:00" },
    archiveLabel: "لقاءات الدورة",
  },
  {
    slug: "wednesday",
    title: "حلقة الأربعاء",
    theme: "تجويد – تصحيح تلاوة",
    joinHref: zoomHref,
    schedule: { day: 3, time: "19:30" },
    archiveLabel: "الحلقات السابقة",
  },
  {
    slug: "thursday",
    title: "مجلس الخميس",
    theme: "درس إيماني",
    joinHref: meetHref,
    schedule: { day: 4, time: "22:00" },
  },
];

const summaryBySlug = new Map(majlisCatalog.map((majlis) => [majlis.slug, majlis]));

export function getMajlisSummary(slug: string): MajlisSummary | undefined {
  return summaryBySlug.get(slug);
}

export function majlisPath(slug: string): string {
  return `/majlis/${slug}`;
}
