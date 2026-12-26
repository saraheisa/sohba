"use client";

import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import type { AppSettings } from "@/modules/khawater/application/ports/repositories";
import type { ModerationQueue } from "@/modules/khawater/application/use-cases/moderation";
import type { AyatView } from "@/modules/khawater/application/views";
import { rangeLabel } from "@/modules/khawater/domain/ayah-range";
import { addDays } from "@/modules/khawater/domain/daily-ayah";
import { REPORT_REASONS, type ModerationAction, type ReportReason } from "@/modules/khawater/domain/report";
import { getSurah, SURAHS } from "@/modules/khawater/domain/surahs";
import { type Track, useAudio } from "@/modules/khawater/ui/audio/AudioDock";
import { trackFrom } from "@/modules/khawater/ui/audio/tracks";
import { toArabicNumber } from "@/modules/khawater/ui/format";
import { lanternApi, type PlannedDay } from "./api";
import type { PanelProps } from "./LanternRoom";
import styles from "./lantern.module.css";
import own from "./khawater-desks.module.css";

type OnError = PanelProps["onError"];

/** «القارئ»: one reciter for every recitation in خواطر. */
export function ReciterDesk({ onError }: { onError: OnError }) {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [reciters, setReciters] = useState<{ id: string; name: string }[]>([]);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    lanternApi
      .khawaterSettings()
      .then((data) => {
        setSettings(data.settings);
        setReciters(data.reciters);
      })
      .catch((error: unknown) => setNotice(onError(error)));
  }, [onError]);

  async function pick(reciterId: string) {
    setNotice("");
    try {
      setSettings((await lanternApi.saveKhawaterSettings({ reciterId })).settings);
      setNotice("تم الحفظ ✓");
    } catch (error) {
      setNotice(onError(error));
    }
  }

  return (
    <section className={styles.panel} aria-labelledby="reciter-title">
      <label className={styles.field}>
        <span className={styles.panelTitle} id="reciter-title">
          القارئ 🎙️
        </span>
        <select
          className={styles.input}
          value={settings?.reciterId ?? ""}
          disabled={!settings}
          onChange={(event) => void pick(event.target.value)}
        >
          {reciters.map((reciter) => (
            <option key={reciter.id} value={reciter.id}>
              {reciter.name}
            </option>
          ))}
        </select>
      </label>
      {notice && <p className={styles.fine}>{notice}</p>}
    </section>
  );
}

function dayName(day: string, today: string): string {
  if (day === today) return "اليوم";
  if (day === addDays(today, 1)) return "غدًا";
  if (day === addDays(today, -1)) return "أمس";
  return new Intl.DateTimeFormat("ar-EG", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${day}T12:00:00Z`),
  );
}

/** «آية اليوم»: pick a day, a surah and a range, hear it, save it. */
export function DailyAyahDesk({ onError }: { onError: OnError }) {
  const audio = useAudio();
  const [today, setToday] = useState("");
  const [planned, setPlanned] = useState<PlannedDay[]>([]);
  const [day, setDay] = useState("");
  const [surah, setSurah] = useState(94);
  const [from, setFrom] = useState(5);
  const [to, setTo] = useState(6);
  // Off until she ticks it: a push to everyone is a choice, not a default.
  const [notify, setNotify] = useState(false);
  const [customDay, setCustomDay] = useState(false);
  const dateInput = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<AyatView | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await lanternApi.dailyAyat();
      setToday(data.today);
      setDay((current) => current || data.today);
      setPlanned(data.items);
    } catch (error) {
      setFailure(onError(error));
    }
  }, [onError]);

  useEffect(() => {
    const first = setTimeout(() => void load(), 0);
    return () => clearTimeout(first);
  }, [load]);

  const count = getSurah(surah)?.ayahCount ?? 1;
  const valid = from >= 1 && to >= from && to <= count && to - from < 10;
  const key = `${surah}:${from}-${to}`;

  // Preview the text as soon as the range is valid.
  useEffect(() => {
    if (!valid) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      lanternApi
        .previewAyat(key)
        .then((data) => !cancelled && setPreview(data.ayat))
        .catch((error: unknown) => !cancelled && setFailure(onError(error)));
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key, onError, valid]);

  const track: Track | null = preview ? trackFrom(`preview:${key}`, rangeLabel({ surah, from, to }), "", preview) : null;
  const playing = track ? audio.isCurrent(track.id) && audio.playing : false;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!valid || !day) return;
    setBusy(true);
    setNotice("");
    setFailure("");
    try {
      await lanternApi.saveDailyAyah({ day, range: { surah, from, to }, notify });
      setNotice(day === today ? "تم الحفظ، وستظهر لكل الصُحبة اليوم" : `تم الحفظ لـ${dayName(day, today)}`);
      await load();
    } catch (error) {
      setFailure(onError(error));
    } finally {
      setBusy(false);
    }
  }

  async function remove(target: string) {
    try {
      await lanternApi.removeDailyAyah(target);
      await load();
    } catch (error) {
      setFailure(onError(error));
    }
  }

  function edit(item: PlannedDay) {
    setDay(item.day);
    setCustomDay(item.day !== today && item.day !== addDays(today, 1));
    setSurah(item.range.surah);
    setFrom(item.range.from);
    setTo(item.range.to);
    setNotify(item.notify);
  }

  const dayChoices = today ? [today, addDays(today, 1)] : [];

  return (
    <section className={`${styles.panel} ${styles.wide}`} aria-labelledby="daily-title">
      <h2 className={styles.panelTitle} id="daily-title">
        آية اليوم 📖
      </h2>
      <form className={styles.form} onSubmit={save}>
        <div className={own.days} role="radiogroup" aria-label="اليوم">
          {dayChoices.map((choice) => (
            <button
              key={choice}
              type="button"
              role="radio"
              aria-checked={day === choice}
              className={own.day}
              onClick={() => {
                setDay(choice);
                setCustomDay(false);
              }}
            >
              {dayName(choice, today)}
            </button>
          ))}
          <button
            type="button"
            role="radio"
            aria-checked={customDay}
            className={own.day}
            onClick={() => {
              setCustomDay(true);
              if (dayChoices.includes(day)) setDay(addDays(today, 2));
              // Open the browser's calendar where it can; the visible field below works everywhere.
              requestAnimationFrame(() => {
                const input = dateInput.current;
                input?.focus();
                try {
                  input?.showPicker?.();
                } catch {
                  // Safari before 16 and some webviews: typing in the field still works.
                }
              });
            }}
          >
            {customDay && day ? dayName(day, today) : "يوم آخر"}
          </button>
        </div>
        {customDay && (
          <label className={styles.field}>
            التاريخ
            <input
              ref={dateInput}
              className={styles.input}
              type="date"
              value={day}
              min={today}
              onChange={(event) => event.target.value && setDay(event.target.value)}
            />
          </label>
        )}
        <div className={own.rangeRow}>
          <label className={styles.field}>
            السورة
            <select
              className={styles.input}
              value={surah}
              onChange={(event) => {
                setSurah(Number(event.target.value));
                setFrom(1);
                setTo(1);
              }}
            >
              {SURAHS.map((item) => (
                <option key={item.number} value={item.number}>
                  {item.number}. {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            من آية
            <input
              className={styles.input}
              type="number"
              inputMode="numeric"
              min={1}
              max={count}
              value={from}
              onChange={(event) => {
                const value = Number(event.target.value);
                setFrom(value);
                if (to < value) setTo(value);
              }}
            />
          </label>
          <label className={styles.field}>
            لحد آية
            <input
              className={styles.input}
              type="number"
              inputMode="numeric"
              min={from}
              max={count}
              value={to}
              onChange={(event) => setTo(Number(event.target.value))}
            />
          </label>
        </div>
        {!valid && <p className={styles.warning}>السورة فيها {toArabicNumber(count)} آية، وآية اليوم أقصاها ١٠ آيات.</p>}
        {valid && preview && (
          <div className={own.preview}>
            <p className={own.ayah} translate="no">
              {preview.verses.map((verse) => `${verse.text} ﴿${toArabicNumber(verse.ayah)}﴾`).join(" ")}
            </p>
            {track && (
              <button
                type="button"
                className={own.listen}
                onClick={() => (audio.isCurrent(track.id) ? audio.toggle() : void audio.play(track))}
              >
                {playing ? "إيقاف" : "استمعي إليها قبل الحفظ"}
              </button>
            )}
          </div>
        )}
        <label className={own.check}>
          <input type="checkbox" checked={notify} onChange={(event) => setNotify(event.target.checked)} />
          إرسال إشعار للجميع صباحًا
        </label>
        <button type="submit" className={styles.primary} disabled={!valid || busy || !day}>
          {busy ? "جارٍ الحفظ…" : "احفظي آية اليوم"}
        </button>
        {notice && (
          <p className={`${styles.good} ${own.pop}`} role="status">
            {notice}
          </p>
        )}
        {failure && (
          <p className={styles.error} role="alert">
            {failure}
          </p>
        )}
      </form>

      {planned.length > 0 && (
        <div className={own.planned}>
          <h3 className={own.subTitle}>المجدولة</h3>
          <ul className={styles.list}>
            {planned.map((item) => (
              <li key={item.day} data-ok="true">
                <strong>{dayName(item.day, today)}</strong>
                <span>
                  {rangeLabel(item.range)}
                  {item.notify ? " · 🔔" : ""}
                </span>
                <span className={own.rowActions}>
                  <button type="button" className={styles.quiet} onClick={() => edit(item)}>
                    تعديل
                  </button>
                  <button type="button" className={styles.quiet} onClick={() => void remove(item.day)}>
                    احذفيها
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

const actionLabels: Record<ModerationAction, string> = {
  hide: "إخفاء",
  delete: "حذف",
  ignore: "تجاهل",
  approve: "نشر",
};

/** «البلاغات»: reported khawater, first khawater waiting for review, and the review switch. */
export function ReportsDesk({ onError }: { onError: OnError }) {
  const [queue, setQueue] = useState<ModerationQueue | null>(null);
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setQueue(await lanternApi.reports());
      setFailure("");
    } catch (error) {
      setFailure(onError(error));
    }
  }, [onError]);

  useEffect(() => {
    const first = setTimeout(() => void load(), 0);
    return () => clearTimeout(first);
  }, [load]);

  async function act(id: string, action: ModerationAction) {
    setBusy(`${id}:${action}`);
    try {
      setQueue(await lanternApi.moderate(id, action));
    } catch (error) {
      setFailure(onError(error));
    } finally {
      setBusy(null);
    }
  }


  const open = (queue?.reports.length ?? 0) + (queue?.pending.length ?? 0);

  return (
    <section className={`${styles.panel} ${styles.wide}`} aria-labelledby="reports-title">
      <h2 className={styles.panelTitle} id="reports-title">
        البلاغات 🚩 {open > 0 && <span className={own.count}>{toArabicNumber(open)}</span>}
      </h2>
      {failure && (
        <p className={styles.error} role="alert">
          {failure}
        </p>
      )}
      {queue && open === 0 && <p className={styles.note}>لا توجد بلاغات. الحمد لله 🌿</p>}

      {queue?.pending.map((item) => (
        <article key={item.id} className={own.report}>
          <div className={own.reportHead}>
            <Link className={own.reportLink} href={`/k/${item.shortId}`} target="_blank">
              {item.label} · {item.name} ↗
            </Link>
            <span className={own.tag}>في انتظار المراجعة</span>
          </div>
          <p className={own.reportText}>{item.body}</p>
          <div className={styles.row}>
            {(["approve", "delete"] as const).map((action) => (
              <button
                key={action}
                type="button"
                className={action === "delete" ? styles.danger : styles.primary}
                disabled={busy !== null}
                onClick={() => void act(item.id, action)}
              >
                {actionLabels[action]}
              </button>
            ))}
          </div>
        </article>
      ))}

      {queue?.reports.map((item) => (
        <article key={item.khatera.id} className={own.report}>
          <div className={own.reportHead}>
            <Link className={own.reportLink} href={`/k/${item.khatera.shortId}`} target="_blank">
              {item.khatera.label} · {item.khatera.name} ↗
            </Link>
            <span className={own.tag}>
              {Object.entries(item.reasons)
                .map(([reason, total]) => `${REPORT_REASONS[reason as ReportReason]} ×${toArabicNumber(total ?? 0)}`)
                .join(" · ")}
            </span>
          </div>
          <p className={own.reportText}>{item.khatera.body}</p>
          {item.khatera.status === "hidden" && <p className={styles.fine}>مخفية حاليًا</p>}
          <div className={styles.row}>
            {(["hide", "delete", "ignore"] as const).map((action) => (
              <button
                key={action}
                type="button"
                className={action === "delete" ? styles.danger : styles.quiet}
                disabled={busy !== null}
                onClick={() => void act(item.khatera.id, action)}
              >
                {actionLabels[action]}
              </button>
            ))}
          </div>
        </article>
      ))}

      {/* «مراجعة أول خاطرة من كل جهاز» is hidden for now; the setting and its API stay. */}
    </section>
  );
}
