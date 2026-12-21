"use client";

import { useState, type FormEvent } from "react";
import { majlisCatalog } from "@/data/majlis";
import type { DispatchLog, ReminderKind } from "@/lib/push/types";
import { lanternApi } from "./api";
import type { PanelProps } from "./LanternRoom";
import styles from "./lantern.module.css";

const kinds: { kind: ReminderKind; label: string }[] = [
  { kind: "morning", label: "صباح يوم المجلس" },
  { kind: "soon", label: "قبلها بنص ساعة" },
  { kind: "now", label: "قبلها بدقيقة (بدأنا!)" },
];

/**
 * The real thing: sends to every subscriber of the chosen audience. Deliberately
 * styled and worded differently from the test bench, and the server demands the exact
 * recipient count back as confirmation.
 */
export function Megaphone({ overview, reload, onError }: PanelProps) {
  const [mode, setMode] = useState<"reminder" | "announcement">("reminder");
  const [majlis, setMajlis] = useState(majlisCatalog[0]?.slug ?? "");
  const [audience, setAudience] = useState("");
  const [kind, setKind] = useState<ReminderKind>("soon");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DispatchLog | null>(null);
  const [message, setMessage] = useState("");

  const target = mode === "reminder" ? majlis : audience;
  const recipients = target
    ? (overview.totals.byMajlis.find((item) => item.slug === target)?.devices ?? 0)
    : overview.totals.devices;
  const ready = mode === "reminder" ? Boolean(majlis) : Boolean(title.trim() && body.trim());

  function reset() {
    setConfirming(false);
    setTyped("");
  }

  async function fire(event: FormEvent) {
    event.preventDefault();
    if (!confirming) {
      setConfirming(true);
      setResult(null);
      setMessage("");
      return;
    }
    if (Number(typed) !== recipients) return;
    setBusy(true);
    try {
      const response = await lanternApi.broadcast(
        mode === "reminder"
          ? { type: "reminder", majlis, kind, confirm: recipients }
          : { type: "announcement", title, body, majlis: audience || undefined, confirm: recipients },
      );
      setResult(response.log);
      if (mode === "announcement") {
        setTitle("");
        setBody("");
      }
      reset();
      await reload();
    } catch (error) {
      setMessage(onError(error));
      reset();
      await reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`${styles.panel} ${styles.megaphone}`} aria-labelledby="megaphone-title">
      <h2 className={styles.panelTitle} id="megaphone-title">
        مكبّر الصوت 📣
      </h2>
      <p className={styles.dangerBadge}>ده مش تجربة. اللي هيتبعت من هنا بيوصل لكل المشتركات فعلًا.</p>

      <form className={styles.form} onSubmit={(event) => void fire(event)}
        // Any edit to the message cancels a pending confirmation, so you always confirm what you see.
        onChange={(event) => {
          if ((event.target as HTMLElement).dataset.confirm !== "true") reset();
        }}
      >
        <div className={styles.segmented} role="radiogroup" aria-label="نوع الرسالة">
          {(["reminder", "announcement"] as const).map((value) => (
            <label key={value}>
              <input type="radio" name="mode" checked={mode === value} onChange={() => setMode(value)} />
              <span>{value === "reminder" ? "تذكير مجلس دلوقتي" : "إعلان بكلامك"}</span>
            </label>
          ))}
        </div>

        {mode === "reminder" ? (
          <>
            <label className={styles.field}>
              <span>المجلس</span>
              <select className={styles.input} value={majlis} onChange={(event) => setMajlis(event.target.value)}>
                {majlisCatalog.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.field}>
              <span>أنهي تذكير</span>
              <select className={styles.input} value={kind} onChange={(event) => setKind(event.target.value as ReminderKind)}>
                {kinds.map((item) => (
                  <option key={item.kind} value={item.kind}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </>
        ) : (
          <>
            <label className={styles.field}>
              <span>لمين</span>
              <select className={styles.input} value={audience} onChange={(event) => setAudience(event.target.value)}>
                <option value="">كل المشتركات</option>
                {majlisCatalog.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    مشتركات {item.title}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.field}>
              <span>العنوان</span>
              <input className={styles.input} value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} />
            </label>
            <label className={styles.field}>
              <span>الرسالة</span>
              <textarea
                className={styles.input}
                value={body}
                maxLength={240}
                rows={3}
                onChange={(event) => setBody(event.target.value)}
              />
            </label>
          </>
        )}

        <p className={styles.note}>هيوصل لـ {recipients} جهاز.</p>

        {confirming && (
          <label className={styles.confirm}>
            <span>
              للتأكيد اكتبي عدد الأجهزة: <strong>{recipients}</strong>
            </span>
            <input
              className={styles.input}
              inputMode="numeric"
              value={typed}
              data-confirm="true"
              onChange={(event) => {
                setTyped(event.target.value.replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))));
              }}
              autoFocus
            />
          </label>
        )}

        <div className={styles.row}>
          <button
            type="submit"
            className={styles.danger}
            disabled={busy || !ready || recipients === 0 || (confirming && Number(typed) !== recipients)}
          >
            {busy ? "بنذيع…" : confirming ? `ابعتي لـ ${recipients} جهاز 📣` : "جهّزي الإرسال"}
          </button>
          {confirming && (
            <button type="button" className={styles.ghost} onClick={reset}>
              لأ، استني
            </button>
          )}
        </div>
      </form>

      {recipients === 0 && <p className={styles.fine}>مفيش مشتركات هنا لسه، فالزرار نايم.</p>}
      {result && (
        <p className={result.failed === 0 ? styles.good : styles.warning} role="status">
          اتذاع ✓ وصل {result.sent}
          {result.failed > 0 && `، فشل ${result.failed}`}
          {result.removed > 0 && `، واتشال ${result.removed} اشتراك منتهي`}.
        </p>
      )}
      {message && (
        <p className={styles.error} role="alert">
          {message}
        </p>
      )}
    </section>
  );
}
