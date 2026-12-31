"use client";

import { useState } from "react";
import { majlisCatalog } from "@/data/majlis";
import { NotificationHelp } from "@/components/NotificationHelp";
import { isIos } from "@/lib/push/client";
import type { PushDevice } from "@/lib/push/use-push-device";
import { useSiteMove } from "@/lib/use-site-move";
import { formatCairoSchedule } from "@/lib/schedule";
import styles from "./PushOptIn.module.css";

function MajlisChoice({
  value,
  onChange,
  disabled,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  disabled: boolean;
}) {
  const toggle = (slug: string) =>
    onChange(value.includes(slug) ? value.filter((item) => item !== slug) : [...value, slug]);

  return (
    <fieldset className={styles.choices} disabled={disabled}>
      <legend className={styles.legend}>فكّريني بـ:</legend>
      {majlisCatalog.map((majlis) => (
        <label key={majlis.slug} className={styles.chip}>
          <input type="checkbox" checked={value.includes(majlis.slug)} onChange={() => toggle(majlis.slug)} />
          <span>
            {majlis.title}
            <small>{formatCairoSchedule(majlis.schedule)}</small>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

export function PushOptIn({ push }: { push: PushDevice }) {
  const [choice, setChoice] = useState<string[] | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const selected = choice ?? push.majlis;

  if (push.environment === "server" || push.phase === "server-off") return null;

  const header = (
    <h2 className={styles.title} id="push-opt-in">
      تذكير المجالس 🔔
    </h2>
  );

  if (push.environment !== "supported") {
    const message =
      push.environment === "ios-needs-install"
        ? "على الآيفون والآيباد، التذكير بيشتغل بعد ما تضيفي صُحبة للشاشة الرئيسية: زر المشاركة ⎋ ← «إضافة إلى الشاشة الرئيسية»، وبعدين افتحيها من الأيقونة."
        : push.environment === "in-app-browser"
          ? "إنتِ فاتحة الصفحة من جوّه تطبيق (واتساب أو إنستجرام مثلاً)، وده ما بيدعمش التنبيهات. افتحيها في Safari أو Chrome من قائمة ⋯ ← «فتح في المتصفح»."
          : "المتصفح ده مش بيدعم التنبيهات. جرّبي آخر إصدار من Chrome أو Safari أو Firefox.";
    return (
      <div className={styles.panel}>
        {header}
        <p className={styles.copy}>{message}</p>
      </div>
    );
  }

  const saveChoice = (next: string[]) => {
    setChoice(next);
    if (push.phase === "on" && next.length > 0) void push.saveMajlis(next).then(() => setChoice(null));
  };

  return (
    <div className={styles.panel}>
      {header}

      {push.phase === "on" ? (
        <>
          <p className={styles.status}>
            <span className={styles.dot} aria-hidden="true" /> التذكير شغال على الجهاز ده
          </p>
          <p className={styles.copy}>هنفكرك بمواعيد المجالس🤍</p>
          <MajlisChoice value={selected} onChange={saveChoice} disabled={push.busy !== null} />
          {selected.length === 0 && (
            <p className={styles.note}>اختاري مجلس واحد على الأقل، أو اقفلي التذكير خالص من تحت.</p>
          )}
          {push.notice === "welcome-sent" && (
            <p className={styles.good} role="status">
              بعتنالك تنبيه ترحيب دلوقتي ✨ لو ما ظهرش، افتحي «مجاش تنبيه؟».
            </p>
          )}
          {push.notice === "welcome-sent" && isIos() && (
            <p className={styles.note}>
              لو وصلك التنبيه وعندك أيقونة صُحبة القديمة على الشاشة، امسحيها علشان التذكير ما يوصلكيش مرتين.
            </p>
          )}
          {push.notice === "moved" && (
            <p className={styles.good} role="status">
              التذكير اتنقل للعنوان الجديد 🌿 وبعتنالك تنبيه دلوقتي للتأكيد.
            </p>
          )}
          {push.notice === "welcome-failed" && (
            <p className={styles.error} role="status">
              الجهاز اتسجل، بس تنبيه الترحيب ما اتبعتش. جرّبي «ابعتي تنبيه تجربة» كمان شوية.
            </p>
          )}
          {push.notice === "saved" && (
            <p className={styles.good} role="status">
              اتحفظ اختيارك 🌿
            </p>
          )}

          <details className={styles.help} open={helpOpen} onToggle={(event) => setHelpOpen(event.currentTarget.open)}>
            <summary>مجاش تنبيه؟</summary>
            <p className={styles.note}>ابعتي لنفسك تنبيه تجربة، هيوصل للجهاز ده بس:</p>
            <button
              className={styles.quiet}
              type="button"
              onClick={() => void push.test()}
              disabled={push.busy !== null}
            >
              {push.busy === "test" ? "بنبعت..." : "ابعتي تنبيه تجربة"}
            </button>
            {push.notice === "test-sent" && !push.received && (
              <p className={styles.note} role="status">
                اتبعت. استني ثواني…
              </p>
            )}
            {push.received && (
              <p className={styles.good} role="status">
                المتصفح استلم التنبيه ✓ لو ما شفتيهوش على الشاشة، يبقى إعدادات الجهاز مخبّياه:
              </p>
            )}
            <NotificationHelp reason="hidden" />
          </details>

          <button className={styles.link} type="button" onClick={() => void push.disable()} disabled={push.busy !== null}>
            {push.busy === "disable" ? "لحظة..." : "إيقاف التذكير على الجهاز ده"}
          </button>
        </>
      ) : push.phase === "denied" ? (
        <>
          <p className={styles.copy}>الإشعارات مقفولة للموقع ده، فمش هنقدر نفكرك. تقدري تفتحيها كده:</p>
          <NotificationHelp reason="denied" />
          <p className={styles.note}>وبعد ما تفتحيها، حدّثي الصفحة واضغطي «فعّلي التذكير».</p>
        </>
      ) : (
        <>
          <p className={styles.copy}>
            {push.notice === "disabled"
              ? "التذكير اتقفل على الجهاز ده. تقدري ترجّعيه في أي وقت 🤍"
              : <WhyEnable />}
          </p>
          <MajlisChoice value={selected} onChange={saveChoice} disabled={push.busy !== null || push.phase === "checking"} />
          <button
            className={styles.primary}
            type="button"
            onClick={() => void push.enable(selected)}
            disabled={push.busy !== null || push.phase === "checking" || selected.length === 0}
          >
            {push.busy === "enable" ? "لحظة..." : push.phase === "checking" ? "بنجهّز..." : "فعّلي التذكير"}
          </button>
          <p className={styles.fine}>هيطلب منك المتصفح إذن الإشعارات، اختاري «سماح».</p>
        </>
      )}

      {push.error && (
        <p className={styles.error} role="alert">
          {push.error}
        </p>
      )}
    </div>
  );
}

function WhyEnable() {
  return useSiteMove().arrived
    ? "فاضل خطوة واحدة: اضغطي «فعّلي التذكير» علشان ينتقل معاكِ للعنوان الجديد. اختياراتك زي ما هي."
    : "فعّلي التذكير علشان يوصلك تنبيه لطيف يوم المجلس، من غير ما يفوتك اللقاء.";
}
