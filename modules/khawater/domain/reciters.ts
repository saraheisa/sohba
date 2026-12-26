/**
 * Reciters offered in «السجل»: every verse-by-verse reciter Quran.com lists
 * (quran.com/reciters, checked Dec 2026). Ahmad al-Nufais isn't offered by Quran.com or
 * AlQuran Cloud, so Al-Husary is the default.
 *
 * qfRecitationId: Quran Foundation recitation id (Content API v4, the same ids Quran.com uses).
 * alquranEdition: the AlQuran Cloud verse-by-verse edition with the same voice, used when
 * Quran Foundation is down or not set up. Null where AlQuran Cloud has no such edition:
 * then the ayat still show, without audio, until Quran Foundation answers.
 */
export interface Reciter {
  id: string;
  name: string;
  qfRecitationId: number;
  alquranEdition: string | null;
}

export const RECITERS: readonly Reciter[] = [
  { id: "husary", name: "محمود خليل الحصري", qfRecitationId: 6, alquranEdition: "ar.husary" },
  { id: "husary-muallim", name: "محمود خليل الحصري (المعلّم)", qfRecitationId: 12, alquranEdition: null },
  { id: "alafasy", name: "مشاري العفاسي", qfRecitationId: 7, alquranEdition: "ar.alafasy" },
  { id: "alafasy-2", name: "مشاري العفاسي (تسجيل ثانٍ)", qfRecitationId: 173, alquranEdition: "ar.alafasy" },
  { id: "minshawi", name: "محمد صديق المنشاوي", qfRecitationId: 9, alquranEdition: "ar.minshawi" },
  { id: "minshawi-kids", name: "محمد صديق المنشاوي (مع الأطفال)", qfRecitationId: 168, alquranEdition: null },
  { id: "abdulbasit", name: "عبد الباسط عبد الصمد (مرتّل)", qfRecitationId: 2, alquranEdition: "ar.abdulbasitmurattal" },
  { id: "abdulbasit-mujawwad", name: "عبد الباسط عبد الصمد (مجوّد)", qfRecitationId: 1, alquranEdition: null },
  { id: "sudais", name: "عبد الرحمن السديس", qfRecitationId: 3, alquranEdition: "ar.abdurrahmaansudais" },
  { id: "shuraym", name: "سعود الشريم", qfRecitationId: 10, alquranEdition: "ar.saoodshuraym" },
  { id: "shatri", name: "أبو بكر الشاطري", qfRecitationId: 4, alquranEdition: "ar.shaatree" },
  { id: "rifai", name: "هاني الرفاعي", qfRecitationId: 5, alquranEdition: "ar.hanirifai" },
  { id: "ajmy", name: "أحمد بن علي العجمي", qfRecitationId: 19, alquranEdition: "ar.ahmedajamy" },
  { id: "muaiqly", name: "ماهر المعيقلي", qfRecitationId: 159, alquranEdition: "ar.mahermuaiqly" },
  { id: "ghamdi", name: "سعد الغامدي", qfRecitationId: 13, alquranEdition: null },
  { id: "dossari", name: "ياسر الدوسري", qfRecitationId: 174, alquranEdition: null },
  { id: "jaber", name: "عبد الله علي جابر", qfRecitationId: 158, alquranEdition: null },
  { id: "baleela", name: "بندر بليلة", qfRecitationId: 160, alquranEdition: null },
  { id: "tunaiji", name: "خليفة الطنيجي", qfRecitationId: 161, alquranEdition: null },
  { id: "tahoun", name: "أحمد عبد الحميد طاحون", qfRecitationId: 176, alquranEdition: null },
  { id: "abusharida", name: "عبد الله حمد أبو شريدة", qfRecitationId: 175, alquranEdition: null },
];

export const DEFAULT_RECITER_ID = "husary";

export function getReciter(id: string | null | undefined): Reciter | undefined {
  return RECITERS.find((reciter) => reciter.id === id);
}

export function reciterOrDefault(id: string | null | undefined): Reciter {
  return getReciter(id) ?? getReciter(DEFAULT_RECITER_ID)!;
}
