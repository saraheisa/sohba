"use client";

import { useEffect, useRef, useState } from "react";
import { majlisCatalog } from "@/data/majlis";
import { currentChoice, lookAround, stopHere, takeAlong } from "@/lib/leave-old-site";
import { PushFlowError, errorText, isIos, isStandalone } from "@/lib/push/client";
import { siteMoveStore } from "@/lib/site-move";
import { useSiteMove } from "@/lib/use-site-move";
import styles from "./SiteMove.module.css";

const LATER_KEY = "sohba-move-later";

/**
 * On an old address: sends visitors without reminders to the new one, and invites members
 * with reminders to bring them along. Shows nothing anywhere else.
 */
export function SiteMove({ home }: { home: string }) {
  const move = useSiteMove();
  const started = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [majlis, setMajlis] = useState<string[] | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    // Any trouble finding out leaves the page exactly as it was before the move.
    lookAround(home).catch(() => siteMoveStore.set({ status: "home", arrived: false }));
  }, [home]);

  const steps = move.status === "staying" && isIos() && isStandalone();
  const subscribed = move.status === "staying" && move.subscribed;

  // The iPhone app added again starts empty, so remind her what she had picked.
  useEffect(() => {
    if (!steps || !subscribed) return;
    let cancelled = false;
    currentChoice()
      .then((choice) => {
        if (!cancelled) setMajlis(choice);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [steps, subscribed]);

  if (move.status !== "staying" || hidden || wasPutOff()) return null;
  const { to } = move;
  const address = new URL(to).host;

  function later() {
    try {
      window.sessionStorage.setItem(LATER_KEY, "1");
    } catch {
      // private mode: it comes back on the next page load
    }
    setHidden(true);
  }

  /** Ends by leaving or reloading the page, unless it fails. */
  async function run(task: () => Promise<string | void>) {
    setBusy(true);
    setError(null);
    try {
      const next = await task();
      if (next) window.location.href = next;
      else window.location.reload();
    } catch (failure) {
      // Switched in another tab meanwhile: a fresh look sends her along.
      if (failure instanceof PushFlowError && failure.code === "moved") window.location.reload();
      setError(errorText(failure));
    } finally {
      setBusy(false);
    }
  }

  const picked = majlisCatalog.filter((item) => majlis?.includes(item.slug)).map((item) => item.title);

  return (
    <aside className={styles.card} aria-labelledby="site-move-title">
      <h2 className={styles.title} id="site-move-title">
        صُحبة انتقلت لعنوان جديد 🌿
      </h2>

      {steps ? (
        <>
          <p className={styles.copy}>
            {subscribed ? "التذكير شغال هنا زي ما هو لحد ما تخلصي الخطوات دي:" : "علشان تفتحيها من الشاشة الرئيسية:"}
          </p>
          <ol className={styles.steps}>
            <li>
              افتحي Safari واكتبي <bdi dir="ltr">{address}</bdi>
            </li>
            <li>من زر المشاركة ⎋ اختاري «إضافة إلى الشاشة الرئيسية».</li>
            <li>
              افتحي صُحبة من الأيقونة الجديدة وفعّلي التذكير.
              {picked.length > 0 && <small>اختياراتك الحالية: {picked.join("، ")}</small>}
            </li>
            <li>{subscribed ? "لما يوصلك تنبيه الترحيب، ارجعي هنا واضغطي الزر ده، وبعدها امسحي الأيقونة دي." : "امسحي الأيقونة دي."}</li>
          </ol>
          {subscribed && (
            <button className={styles.primary} type="button" onClick={() => void run(stopHere)} disabled={busy}>
              {busy ? "لحظة..." : "وصلني التنبيه هناك، اقفلي القديم"}
            </button>
          )}
        </>
      ) : (
        <>
          <p className={styles.copy}>
            {subscribed ? (
              <>
                التذكير شغال هنا زي ما هو. علشان ينتقل معاكِ إلى <bdi dir="ltr">{address}</bdi>، اضغطي الزر ده، وبعدها «فعّلي
                التذكير» في الصفحة اللي هتفتح.
              </>
            ) : (
              <>
                هتلاقينا من هنا ورايح على <bdi dir="ltr">{address}</bdi>
              </>
            )}
          </p>
          <button className={styles.primary} type="button" onClick={() => void run(() => takeAlong(to))} disabled={busy}>
            {busy ? "لحظة..." : subscribed ? "انقلي التذكير" : "افتحي العنوان الجديد"}
          </button>
        </>
      )}

      {error && (
        <p className={styles.error} role="alert">
          {error}
          {subscribed && " التذكير القديم لسه شغال."}
        </p>
      )}
      <button className={styles.link} type="button" onClick={later} disabled={busy}>
        مش دلوقتي
      </button>
    </aside>
  );
}

/** Put off until she opens the site again. */
function wasPutOff(): boolean {
  try {
    return window.sessionStorage.getItem(LATER_KEY) === "1";
  } catch {
    return false;
  }
}
