import { getMajlis, majlisPath } from "@/data/majlis";
import type { Schedule } from "@/lib/schedule";

export interface Resource {
  title: string;
  href: string;
  description?: string;
  schedule?: Schedule;
  archiveHref?: string;
}

export interface ResourceSection {
  id: string;
  title: string;
  resources: Resource[];
}

function fromMajlis(slug: string): Resource {
  const majlis = getMajlis(slug);
  if (!majlis) throw new Error(`Missing majlis: ${slug}`);

  return {
    title: majlis.title,
    description: majlis.theme,
    href: majlis.joinHref,
    schedule: majlis.schedule,
    archiveHref: majlisPath(majlis.slug),
  };
}

export const resourceSections: ResourceSection[] = [
  {
    id: "weekly-gatherings",
    title: "المجالس الأسبوعية",
    resources: [
      fromMajlis("monday"),
      {
        title: "حلقة الأربعاء",
        description: "تجويد – تصحيح تلاوة",
        href: "https://us05web.zoom.us/j/6964907339?pwd=D5Ion72b2b900VBNHtC7IdZ7S8b7lN.1",
        schedule: { day: 3, time: "19:30" },
      },
      {
        title: "دورة أسرار السعادة",
        href: "https://us05web.zoom.us/j/6964907339?pwd=D5Ion72b2b900VBNHtC7IdZ7S8b7lN.1",
        schedule: { day: 2, time: "20:00" },
      },
      fromMajlis("thursday"),
    ],
  },
  {
    id: "daily-quran",
    title: "ورد القرآن اليومي",
    resources: [
      {
        title: "رفقة صُحبة رقم ١",
        description: "سجلي باسمك وبعد القراءة اضغطي على (تم)",
        href: "https://rifqa.online/?join=Y3EJ4U",
      },
      {
        title: "رفقة صُحبة رقم ٢",
        description: "لاكتمال العدد",
        href: "https://rifqa.online/?join=3JQ2VE",
      },
    ],
  },
  {
    id: "courses",
    title: "الدورات",
    resources: [
      {
        title: "من تقرب إلي شبرا",
        description: "دخول مباشر",
        href: "https://login.awelshebr.net/courses/products/b0e8d58b-9603-4cfa-ab84-48bddc29fa21",
        schedule: { day: null, time: "14:00" },
      },
      {
        title: "في ظلال الحبيب",
        description: "السيرة من بيت النبوة",
        href: "https://login.awelshebr.net/courses/products/fcb36b67-fee9-4151-b15b-62755d96004b",
      },
      {
        title: "في ظلال الحبيب",
        description: "كتاب الشمائل المحمدية",
        href: "https://login.awelshebr.net/courses/products/0d5f5e33-7672-49d8-b85b-8974d61ef175",
      },
      {
        title: "دورة الاستعداد لرمضان",
        description: "للشيخ أمجد سمير",
        href: "https://login.awelshebr.net/courses/products/0d5f5e33-7672-49d8-b85b-8974d61ef175",
      },
    ],
  },
  {
    id: "useful-links",
    title: "لينكات مفيدة",
    resources: [
      {
        title: "تدبر وحفظ القرآن",
        href: "https://youtube.com/@gehadhafez_5134?si=YsbbgxrP87q-Ft99",
      },
      {
        title: "برنامج غريب القرآن",
        href: "https://youtu.be/nMezLNQzD_4?si=wE-Xw2J2yPidX9fv",
      },
      {
        title: "الباحث القرآني",
        href: "https://share.google/fMmweCWtG3C0YhtfO",
      },
      {
        title: "السيرة النبوية",
        description: "ملفات صوتية MP3",
        href: "https://drive.google.com/drive/folders/1PrOie6StMLA8Z3cuageOb1UXPUZiFEaz",
      },
      {
        title: "صوتيات الشيخ أمجد سمير",
        description: "تسجيلات صوتية لمحاضرات الشيخ أمجد سمير",
        href: "https://t.me/Amgad_Samir_Sawtiat",
      },
      { title: "جمعية خيرا للصدقات", href: "https://t.me/khiran00" },
      {
        title: "أدعية وأذكار",
        href: "https://www.instagram.com/ad3ya_azkaar_tasbih?dmpr=bXRlbHpjN3hodDNh&utm_source=qr",
      },
      {
        title: "تلاوات قرآنية",
        description: "Reels",
        href: "https://www.instagram.com/reel/Cl1tekSIJ0l/?hvrq=MW5hNzN3c3c4bmtqeQ==",
      },
      {
        title: "مقاطع تفسيرية",
        description: "Reels",
        href: "https://www.facebook.com/share/1CaBjtGs6h/?mibextid=wwXIfr",
      },
      {
        title: "أذكار وأدعية",
        href: "https://www.instagram.com/soulfulnoor_1?gwpx=MXZzNjVueXZ1bWVqcw%3D%3D&utm_source=qr",
      },
      {
        title: "خرائط ذهنية لمواضيع سور القرآن الكريم",
        href: "https://drive.google.com/drive/folders/1qp8ORPB8nZgkpGOucQ94uLKOaNpGyIF2?usp=drive_link",
      },
    ],
  },
];
