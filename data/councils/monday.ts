import { shadiaHost, type MajlisDetail } from "@/data/majlis";
import { knowYourself } from "@/data/series/know-yourself";

export const detail: MajlisDetail = {
  host: shadiaHost,
  joinLabel: "رابط المجلس",
  series: knowYourself,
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
    {
      date: "2026-12-21",
      title: "اعرف من أنت: المجلس الأول",
      summaryHref: "/majlis/monday/know-yourself/1",
    },
    {
      date: "2026-12-28",
      title: "اعرف من أنت: المجلس الثاني",
      summaryHref: "/majlis/monday/know-yourself/2",
    },
  ],
};
