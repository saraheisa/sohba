import { type AyahRange, ayahCount, validateRange } from "../../domain/ayah-range";
import { addDays, cairoDayOf, DAILY_AYAH_MAX, type DailyAyah, validateDay } from "../../domain/daily-ayah";
import { DomainError } from "../../domain/errors";
import { getReciter, type Reciter, reciterOrDefault } from "../../domain/reciters";
import type { AppSettings } from "../ports/repositories";
import type { KhawaterDeps } from "../deps";
import { loadAyat, type AyatView } from "../views";

export interface DailyAyahView {
  day: string;
  /** True when no ayah was set for today and an earlier day's is shown. */
  carriedOver: boolean;
  range: AyahRange;
  reciter: Pick<Reciter, "id" | "name">;
  notify: boolean;
  ayat: AyatView;
}

async function present(deps: KhawaterDeps, value: DailyAyah, today: string): Promise<DailyAyahView> {
  // Always the reciter chosen now, so a change in «السجل» shows on the next page load.
  const reciter = reciterOrDefault((await deps.settings.get()).reciterId);
  return {
    day: value.day,
    carriedOver: value.day !== today,
    range: value.range,
    reciter: { id: reciter.id, name: reciter.name },
    notify: value.notify,
    ayat: await loadAyat(deps.quran, [value.range], reciter),
  };
}

/** Today's ayah on the Cairo calendar, or the latest one before it. */
export async function getDailyAyah(deps: KhawaterDeps): Promise<DailyAyahView | null> {
  const today = cairoDayOf(deps.clock.now());
  const value = await deps.dailyAyat.latestOnOrBefore(today);
  return value ? present(deps, value, today) : null;
}

export interface SetDailyAyahInput {
  day: string;
  range: AyahRange;
  notify: boolean;
}

/** Admin only. The reciter is noted with the day for the record; playback uses the current one. */
export async function setDailyAyah(deps: KhawaterDeps, input: SetDailyAyahInput): Promise<DailyAyah> {
  const day = validateDay(input.day);
  const range = validateRange(input.range);
  if (ayahCount(range) > DAILY_AYAH_MAX) throw new DomainError("too-many-ayat", { max: DAILY_AYAH_MAX });
  const settings = await deps.settings.get();
  const saved = await deps.dailyAyat.upsert({ day, range, reciterId: settings.reciterId, notify: input.notify });
  await deps.notifier.dailyAyahSaved(saved).catch((error: unknown) => {
    deps.log.warn("notify-failed", { reason: error instanceof Error ? error.message : String(error) });
  });
  return saved;
}

export async function removeDailyAyah(deps: KhawaterDeps, day: string): Promise<void> {
  await deps.dailyAyat.remove(validateDay(day));
}

/** The lantern list: from yesterday to two weeks ahead. */
export async function listDailyAyat(deps: KhawaterDeps): Promise<{ today: string; items: DailyAyah[] }> {
  const today = cairoDayOf(deps.clock.now());
  return { today, items: await deps.dailyAyat.between(addDays(today, -1), addDays(today, 14)) };
}

/** The preview in the lantern before saving: text and recitation with the current reciter. */
export async function previewAyat(deps: KhawaterDeps, range: AyahRange): Promise<AyatView> {
  const settings = await deps.settings.get();
  return loadAyat(deps.quran, [validateRange(range)], reciterOrDefault(settings.reciterId));
}

export async function getSettings(deps: KhawaterDeps): Promise<AppSettings> {
  return deps.settings.get();
}

export async function updateSettings(deps: KhawaterDeps, patch: Partial<AppSettings>): Promise<AppSettings> {
  if (patch.reciterId !== undefined && !getReciter(patch.reciterId)) throw new DomainError("unknown-reciter");
  return deps.settings.set(patch);
}
