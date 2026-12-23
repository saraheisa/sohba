"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { getMajlisSummary } from "@/data/majlis";
import type { MajlisTemplates } from "@/lib/admin/types";
import { TEMPLATE_LIMITS, templatePlaceholders } from "@/lib/push/template-text";
import { reminderKinds, type ReminderKind, type ReminderTemplate } from "@/lib/push/types";
import { formatCairoSchedule } from "@/lib/schedule";
import { lanternApi } from "./api";
import type { PanelProps } from "./LanternRoom";
import styles from "./lantern.module.css";

const stages: Record<ReminderKind, { label: string; when: string }> = {
  morning: { label: "🌿 أول اليوم", when: "٨ الصبح بتوقيت القاهرة" },
  soon: { label: "⏳ قبلها بنص ساعة", when: "قبل الميعاد بـ ٣٠ دقيقة" },
  now: { label: "🤍 وقت البداية", when: "قبل الميعاد بدقيقة" },
};

type OnError = PanelProps["onError"];

/** Edits the text of the scheduled reminders. Loads once, so the room's refresh never overwrites typing. */
export function TemplateDesk({ onError }: { onError: OnError }) {
  const [majalis, setMajalis] = useState<MajlisTemplates[] | null>(null);
  const [failure, setFailure] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await lanternApi.templates();
      setMajalis(data.majalis);
      setFailure("");
    } catch (error) {
      setFailure(onError(error));
    }
  }, [onError]);

  useEffect(() => {
    const first = setTimeout(() => void load(), 0);
    return () => clearTimeout(first);
  }, [load]);

  return (
    <section className={`${styles.panel} ${styles.wide}`} aria-labelledby="templates-title">
      <h2 className={styles.panelTitle} id="templates-title">
        كلام التذكير ✍️
      </h2>
      <p className={styles.fine}>
        الكلام اللي بين قوسين بيتملي لوحده وقت الإرسال:{" "}
        {templatePlaceholders.map(({ name, hint }, index) => (
          <span key={name}>
            {index > 0 && " · "}
            <bdi className={styles.token}>{`{${name}}`}</bdi> {hint}
          </span>
        ))}
        .
      </p>

      {majalis ? (
        <div className={styles.folds}>
          {majalis.map((item) => (
            <MajlisEditor key={item.slug} initial={item} onError={onError} />
          ))}
        </div>
      ) : failure ? (
        <>
          <p className={styles.error} role="alert">
            {failure}
          </p>
          <button type="button" className={styles.quiet} onClick={() => void load()}>
            جرّبي تاني
          </button>
        </>
      ) : (
        <p className={styles.note}>بنجيب الكلام…</p>
      )}
    </section>
  );
}

function MajlisEditor({ initial, onError }: { initial: MajlisTemplates; onError: OnError }) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial.templates);
  const [busy, setBusy] = useState<"save" | "reset" | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");

  const majlis = getMajlisSummary(initial.slug);
  if (!majlis) return null;

  const dirty = reminderKinds.some(
    (kind) => draft[kind].title !== saved.templates[kind].title || draft[kind].body !== saved.templates[kind].body,
  );
  const complete = reminderKinds.every((kind) => draft[kind].title.trim() && draft[kind].body.trim());
  const customised = saved.custom.length > 0;
  const state = dirty ? "dirty" : customised ? "saved" : "default";
  const stateText = { dirty: "● تعديلات مش محفوظة", saved: "✓ كلامك محفوظ", default: "الكلام الأصلي" }[state];

  function edit(kind: ReminderKind, change: Partial<ReminderTemplate>) {
    setDraft((current) => ({ ...current, [kind]: { ...current[kind], ...change } }));
    setConfirmingReset(false);
    setNotice("");
    setFailure("");
  }

  async function run(action: "save" | "reset") {
    setBusy(action);
    setNotice("");
    setFailure("");
    try {
      const response =
        action === "save"
          ? await lanternApi.saveTemplates(initial.slug, draft)
          : await lanternApi.resetTemplates(initial.slug);
      setSaved(response.majlis);
      setDraft(response.majlis.templates);
      setNotice(action === "save" ? "اتحفظ ✓ التذكير الجاي هيطلع بالكلام ده." : "رجع الكلام الأصلي ✓");
    } catch (error) {
      setFailure(onError(error));
    } finally {
      setBusy(null);
      setConfirmingReset(false);
    }
  }

  function save(event: FormEvent) {
    event.preventDefault();
    if (dirty && complete && !busy) void run("save");
  }

  return (
    <details className={styles.fold}>
      <summary>
        <strong>{majlis.title}</strong>
        <span className={styles.fine}>{formatCairoSchedule(majlis.schedule)}</span>
        <span className={styles.status} data-state={state}>
          {stateText}
        </span>
      </summary>

      <form className={styles.form} onSubmit={save}>
        <fieldset className={styles.stages} disabled={busy !== null}>
          {reminderKinds.map((kind) => {
            const name = `${majlis.title}، ${stages[kind].label}`;
            return (
              <div key={kind} className={styles.stage}>
                <p className={styles.stageLabel}>
                  <strong>{stages[kind].label}</strong>
                  <span className={styles.fine}>{stages[kind].when}</span>
                </p>
                <input
                  className={styles.input}
                  value={draft[kind].title}
                  maxLength={TEMPLATE_LIMITS.title}
                  aria-label={`عنوان التذكير: ${name}`}
                  placeholder="العنوان"
                  onChange={(event) => edit(kind, { title: event.target.value })}
                />
                <textarea
                  className={styles.input}
                  value={draft[kind].body}
                  maxLength={TEMPLATE_LIMITS.body}
                  rows={4}
                  aria-label={`نص التذكير: ${name}`}
                  placeholder="نص الرسالة"
                  onChange={(event) => edit(kind, { body: event.target.value })}
                />
              </div>
            );
          })}
        </fieldset>

        {!customised && !dirty && (
          <p className={styles.fine}>ده كلام التذكير الجاي. الكلام الأصلي بيبدّل بين جملتين من أسبوع للتاني لحد ما تحفظي كلامك.</p>
        )}

        <div className={styles.row}>
          <button type="submit" className={styles.primary} disabled={!dirty || !complete || busy !== null}>
            {busy === "save" ? "بنحفظ…" : "احفظي"}
          </button>
          {confirmingReset ? (
            <>
              <button type="button" className={styles.danger} disabled={busy !== null} onClick={() => void run("reset")}>
                {busy === "reset" ? "بنرجّع…" : "أيوه، امسحي كلامي"}
              </button>
              <button type="button" className={styles.ghost} disabled={busy !== null} onClick={() => setConfirmingReset(false)}>
                لأ، استني
              </button>
            </>
          ) : (
            <button
              type="button"
              className={styles.quiet}
              disabled={(!customised && !dirty) || busy !== null}
              onClick={() => setConfirmingReset(true)}
            >
              رجّعي الكلام الأصلي
            </button>
          )}
        </div>

        {notice && (
          <p className={styles.good} role="status">
            {notice}
          </p>
        )}
        {failure && (
          <p className={styles.error} role="alert">
            {failure}
          </p>
        )}
      </form>
    </details>
  );
}
