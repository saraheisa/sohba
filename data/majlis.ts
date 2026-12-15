import type { Schedule } from "@/lib/schedule";

export interface Session {
  date: string;
  title: string;
  summaryHref?: string;
}

export interface Majlis {
  slug: string;
  title: string;
  theme: string;
  host: string;
  place?: string;
  joinHref: string;
  schedule: Schedule;
  sessions: Session[];
}

const shadiaHost =
  "في ضيافة صديقتنا شادية، داعية إسلامية وحاصلة على ماجستير في الدراسات الإسلامية";

const meetHref = "https://meet.google.com/jrg-oaos-vtd";

export const majlisList: Majlis[] = [
  {
    slug: "monday",
    title: "مجلس الاثنين",
    theme: "تفسير – تدبر – نقاش",
    host: shadiaHost,
    joinHref: meetHref,
    schedule: { day: 1, time: "21:00" },
    sessions: [
      {
        date: "2026-11-23",
        title: "تفسير سورة الحديد من الآية ١ إلى ٦",
      },
      {
        date: "2026-11-30",
        title: "درس عن الدعوة إلى الله",
        summaryHref:
          "https://drive.google.com/file/d/1RfqzPeNEyQHmBh2g4kvy7uBBWNBJmyOj/view?usp=drive_link",
      },
      {
        date: "2026-12-07",
        title: "تفسير سورة الحديد من الآية ٦ إلى ١٠",
      },
      {
        date: "2026-12-14",
        title: "درس بين الثقة بالنفس والعُجب والكبر",
        summaryHref:
          "https://drive.google.com/file/d/1G9bWD-auMQi6XbhTrmh7y7it7MYcxhk-/view?usp=drive_link",
      },
    ],
  },
  {
    slug: "thursday",
    title: "مجلس الخميس",
    theme: "درس إيماني",
    place: "من أحد مساجد بنما",
    host: shadiaHost,
    joinHref: meetHref,
    schedule: { day: 4, time: "22:00" },
    sessions: [
      {
        date: "2026-11-19",
        title: "في علم الميزان",
        summaryHref:
          "https://drive.google.com/file/d/1k4EIZheY_L_hZ6lYpT1wDjQYbgkH6OE9/view?usp=drive_link",
      },
      {
        date: "2026-11-26",
        title: "الميزان والحوض والصراط والقنطرة",
        summaryHref:
          "https://drive.google.com/file/d/17ZPgL6oAXb2qiqtqUNcXssKcsVPN9-jH/view?usp=drive_link",
      },
      {
        date: "2026-12-03",
        title: "الفرار إلى الله (الشيخ الدكتور مصطفى عبدالحليم)",
        summaryHref:
          "https://drive.google.com/file/d/1rtcEbO7YjLVbo6dner_810WtuAZLFP0-/view?usp=drive_link",
      },
      {
        date: "2026-12-10",
        title: "المشهد الأخير: الجنة",
        summaryHref:
          "https://drive.google.com/file/d/1FKpzU26PfNpBpnG1Oz4YPEwBNCyDe_JP/view?usp=drive_link",
      },
    ],
  },
];

const majlisBySlug = new Map(majlisList.map((majlis) => [majlis.slug, majlis]));

export function getMajlis(slug: string): Majlis | undefined {
  return majlisBySlug.get(slug);
}

export function majlisPath(slug: string): string {
  return `/majlis/${slug}`;
}
