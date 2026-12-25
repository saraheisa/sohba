/**
 * Reciters offered in /lantern. Each one is known to both Quran providers, so switching to
 * the fallback provider keeps the same voice.
 *
 * qfRecitationId: Quran Foundation "recitation_id" (Content API v4, /resources/recitations).
 * alquranEdition: AlQuran Cloud audio edition identifier (cdn.islamic.network).
 */
export interface Reciter {
  id: string;
  name: string;
  qfRecitationId: number;
  alquranEdition: string;
}

export const RECITERS: readonly Reciter[] = [
  { id: "alafasy", name: "مشاري العفاسي", qfRecitationId: 7, alquranEdition: "ar.alafasy" },
  { id: "husary", name: "محمود خليل الحصري", qfRecitationId: 6, alquranEdition: "ar.husary" },
  { id: "minshawi", name: "محمد صديق المنشاوي", qfRecitationId: 9, alquranEdition: "ar.minshawi" },
  { id: "abdulbasit", name: "عبد الباسط عبد الصمد", qfRecitationId: 2, alquranEdition: "ar.abdulbasitmurattal" },
  { id: "sudais", name: "عبد الرحمن السديس", qfRecitationId: 3, alquranEdition: "ar.abdurrahmaansudais" },
  { id: "shatri", name: "أبو بكر الشاطري", qfRecitationId: 4, alquranEdition: "ar.shaatree" },
  { id: "rifai", name: "هاني الرفاعي", qfRecitationId: 5, alquranEdition: "ar.hanirifai" },
  { id: "shuraym", name: "سعود الشريم", qfRecitationId: 10, alquranEdition: "ar.saoodshuraym" },
];

export const DEFAULT_RECITER_ID = "alafasy";

export function getReciter(id: string | null | undefined): Reciter | undefined {
  return RECITERS.find((reciter) => reciter.id === id);
}

export function reciterOrDefault(id: string | null | undefined): Reciter {
  return getReciter(id) ?? getReciter(DEFAULT_RECITER_ID)!;
}
