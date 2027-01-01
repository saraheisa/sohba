import type { Series } from "@/data/majlis";

/**
 * سلسلة «اعرف من أنت». Each lesson is its own page under app/majlis/monday/know-yourself/,
 * so a new one needs a folder there plus a line here (newest last).
 */
export const knowYourself: Series = {
  title: "سلسلة اعرف من أنت",
  source: "من كتاب «الخواء الروحي في زماننا المعاصر» للأستاذة شادية حمود",
  lessons: [
    {
      date: "2026-12-21",
      title: "المجلس الأول",
      summary: "الجسد والروح، وغذاء كلّ منهما",
      href: "/majlis/monday/know-yourself/1",
    },
    {
      date: "2026-12-28",
      title: "المجلس الثاني",
      summary: "تزكية النفس في ضوء سورة الشمس",
      href: "/majlis/monday/know-yourself/2",
    },
  ],
};
