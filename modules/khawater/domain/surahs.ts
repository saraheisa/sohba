/**
 * The 114 surahs: Arabic name and ayah count. This is reference data, not Quran text:
 * the ayat themselves always come from the Quran API as returned.
 */
export interface Surah {
  number: number;
  name: string;
  ayahCount: number;
}

const names = [
  "الفاتحة", "البقرة", "آل عمران", "النساء", "المائدة", "الأنعام", "الأعراف", "الأنفال", "التوبة", "يونس",
  "هود", "يوسف", "الرعد", "إبراهيم", "الحجر", "النحل", "الإسراء", "الكهف", "مريم", "طه",
  "الأنبياء", "الحج", "المؤمنون", "النور", "الفرقان", "الشعراء", "النمل", "القصص", "العنكبوت", "الروم",
  "لقمان", "السجدة", "الأحزاب", "سبأ", "فاطر", "يس", "الصافات", "ص", "الزمر", "غافر",
  "فصلت", "الشورى", "الزخرف", "الدخان", "الجاثية", "الأحقاف", "محمد", "الفتح", "الحجرات", "ق",
  "الذاريات", "الطور", "النجم", "القمر", "الرحمن", "الواقعة", "الحديد", "المجادلة", "الحشر", "الممتحنة",
  "الصف", "الجمعة", "المنافقون", "التغابن", "الطلاق", "التحريم", "الملك", "القلم", "الحاقة", "المعارج",
  "نوح", "الجن", "المزمل", "المدثر", "القيامة", "الإنسان", "المرسلات", "النبأ", "النازعات", "عبس",
  "التكوير", "الانفطار", "المطففين", "الانشقاق", "البروج", "الطارق", "الأعلى", "الغاشية", "الفجر", "البلد",
  "الشمس", "الليل", "الضحى", "الشرح", "التين", "العلق", "القدر", "البينة", "الزلزلة", "العاديات",
  "القارعة", "التكاثر", "العصر", "الهمزة", "الفيل", "قريش", "الماعون", "الكوثر", "الكافرون", "النصر",
  "المسد", "الإخلاص", "الفلق", "الناس",
] as const;

const counts = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
] as const;

export const SURAHS: readonly Surah[] = names.map((name, index) => ({
  number: index + 1,
  name,
  ayahCount: counts[index]!,
}));

export const TOTAL_AYAT = 6236;

/** Global number (1..6236) of the first ayah of each surah, by surah number. */
const firstGlobal: number[] = [];
{
  let running = 1;
  for (const surah of SURAHS) {
    firstGlobal[surah.number] = running;
    running += surah.ayahCount;
  }
}

export function getSurah(number: number): Surah | undefined {
  return Number.isInteger(number) ? SURAHS[number - 1] : undefined;
}

export function isValidAyah(surah: number, ayah: number): boolean {
  const found = getSurah(surah);
  return Boolean(found) && Number.isInteger(ayah) && ayah >= 1 && ayah <= found!.ayahCount;
}

/** 2:255 → 262. Throws on an ayah that doesn't exist, so callers validate first. */
export function globalAyahNumber(surah: number, ayah: number): number {
  if (!isValidAyah(surah, ayah)) throw new RangeError(`No ayah ${surah}:${ayah}`);
  return firstGlobal[surah]! + ayah - 1;
}

/** Strips tashkeel, tatweel and hamza forms so "البقره" finds «البقرة». */
export function normalizeArabic(value: string): string {
  return value
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/^ال|(\s)ال/g, "$1")
    .replace(/^سوره\s*/, "")
    .trim();
}

export function findSurahs(query: string): Surah[] {
  const wanted = normalizeArabic(query);
  if (!wanted) return [...SURAHS];
  return SURAHS.filter((surah) => normalizeArabic(surah.name).includes(wanted));
}
