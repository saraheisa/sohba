"use client";

import { useEffect, useState } from "react";
import { majlisCatalog } from "@/data/majlis";
import { NotificationHelp } from "@/components/NotificationHelp";
import type { DispatchLog, ReminderKind } from "@/lib/push/types";
import { usePushDevice } from "@/lib/push/use-push-device";
import { lanternApi } from "./api";
import type { PanelProps } from "./LanternRoom";
import styles from "./lantern.module.css";

const tests: { kind: ReminderKind | "ping"; label: string }[] = [
  { kind: "ping", label: "🏮 نقرة على الفانوس" },
  { kind: "morning", label: "🌿 صباح يوم المجلس" },
  { kind: "soon", label: "✨ قبلها بنص ساعة" },
  { kind: "now", label: "🌙 قبلها بدقيقة" },
];

type Verdict = "waiting" | "received" | "silent" | null;

/**
 * Test bench. Every button here goes to THIS browser only: the server resolves the
 * target from this browser's device cookie + its live endpoint and has no way to fan out.
 */
export function DeviceBench({ reload, onError }: PanelProps) {
  const push = usePushDevice();
  const [majlis, setMajlis] = useState(majlisCatalog[0]?.slug ?? "");
  const [sending, setSending] = useState<string | null>(null);
  const [result, setResult] = useState<DispatchLog | null>(null);
  const [failure, setFailure] = useState("");
  /** Bumped per delivered test; drives the "browser received it?" timer. */
  const [attempt, setAttempt] = useState(0);
  const [awaiting, setAwaiting] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  // If the service worker hasn't reported the push within 12s, say so.
  useEffect(() => {
    if (attempt === 0) return;
    const timer = setTimeout(() => setTimedOut(true), 12_000);
    return () => clearTimeout(timer);
  }, [attempt]);

  const verdict: Verdict = !awaiting ? null : push.received ? "received" : timedOut ? "silent" : "waiting";

  async function send(kind: ReminderKind | "ping") {
    const subscription = push.currentSubscription();
    if (!subscription) return;
    setSending(kind);
    setFailure("");
    setResult(null);
    setTimedOut(false);
    setAwaiting(false);
    push.clearReceived();
    try {
      const response = await lanternApi.testDevice(subscription.endpoint, kind, majlis);
      setResult(response.log);
      if (response.log.sent === 1) {
        setAwaiting(true);
        setAttempt((value) => value + 1);
      }
      void reload();
    } catch (error) {
      setFailure(onError(error));
    } finally {
      setSending(null);
    }
  }

  const unsupported = push.environment !== "supported" && push.environment !== "server";

  return (
    <section className={`${styles.panel} ${styles.bench}`} aria-labelledby="bench-title">
      <h2 className={styles.panelTitle} id="bench-title">
        طاولة التجارب 🧪
      </h2>
      <p className={styles.badge}>🔒 كل تجربة هنا بتوصل للجهاز اللي إنتِ ماسكاه دلوقتي بس، ومستحيل توصل لحد تاني.</p>

      {unsupported ? (
        <p className={styles.warning}>المتصفح ده مش بيدعم التنبيهات (أو مفتوح جوّه تطبيق). جرّبي من Chrome أو Safari أو Firefox.</p>
      ) : push.phase === "checking" ? (
        <p className={styles.note}>بنبص على الجهاز…</p>
      ) : push.phase === "server-off" ? (
        <p className={styles.error}>السيرفر مش جاهز يبعت (مفاتيح VAPID ناقصة).</p>
      ) : push.phase === "denied" ? (
        <>
          <p className={styles.warning}>الإشعارات مقفولة للموقع ده على الجهاز ده. افتحيها كده:</p>
          <NotificationHelp reason="denied" />
        </>
      ) : push.phase === "off" ? (
        <>
          <p className={styles.note}>
            الجهاز ده مش مشترك، فمفيش حاجة نجرّب عليها. تفعيله هيخليه مشترك في التذكير الحقيقي كمان (تقدري تقفليه بعدين).
          </p>
          <button
            type="button"
            className={styles.primary}
            onClick={() => void push.enable()}
            disabled={push.busy !== null}
          >
            {push.busy === "enable" ? "لحظة…" : "فعّلي التنبيهات على الجهاز ده"}
          </button>
        </>
      ) : (
        <>
          <label className={styles.field}>
            <span>المجلس اللي في التجربة</span>
            <select className={styles.input} value={majlis} onChange={(event) => setMajlis(event.target.value)}>
              {majlisCatalog.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
          <div className={styles.buttonGrid}>
            {tests.map((test) => (
              <button
                key={test.kind}
                type="button"
                className={styles.quiet}
                onClick={() => void send(test.kind)}
                disabled={sending !== null}
              >
                {sending === test.kind ? "بنبعت…" : test.label}
              </button>
            ))}
          </div>

          {result && (
            <ol className={styles.trace} aria-live="polite">
              <li data-ok={result.sent === 1 ? "true" : "false"}>
                {result.sent === 1
                  ? "السيرفر سلّم الرسالة لخدمة الإشعارات ✓"
                  : result.removed
                    ? "الاشتراك ده انتهى عند خدمة الإشعارات واتشال. فعّلي التنبيهات تاني."
                    : `خدمة الإشعارات رفضت: ${result.errors.join(" · ") || "من غير سبب"}`}
              </li>
              {verdict && (
                <li data-ok={verdict === "received" ? "true" : verdict === "silent" ? "false" : undefined}>
                  {verdict === "received"
                    ? "المتصفح استلمها وطلب يعرضها ✓"
                    : verdict === "waiting"
                      ? "مستنيين المتصفح يستلم…"
                      : "المتصفح ما استلمش لسه. ممكن الخدمة متأخرة، أو الصفحة دي مش متحكم فيها الـ service worker (حدّثيها)."}
                </li>
              )}
              {verdict === "received" && (
                <li>
                  ظهرت على الشاشة؟ لو لأ، يبقى الجهاز نفسه مخبّيها:
                  <NotificationHelp reason="hidden" />
                </li>
              )}
            </ol>
          )}
          {failure && (
            <p className={styles.error} role="alert">
              {failure}
            </p>
          )}
        </>
      )}
      {push.error && (
        <p className={styles.error} role="alert">
          {push.error}
        </p>
      )}
    </section>
  );
}
