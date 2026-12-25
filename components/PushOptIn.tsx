"use client";

import { useState } from "react";
import { majlisCatalog } from "@/data/majlis";
import { NotificationHelp } from "@/components/NotificationHelp";
import type { PushDevice } from "@/lib/push/use-push-device";
import { formatCairoSchedule } from "@/lib/schedule";
import styles from "./PushOptIn.module.css";

interface Choice {
  majlis: string[];
  khawater: boolean;
}

function MajlisChoice({
  value,
  onChange,
  disabled,
}: {
  value: Choice;
  onChange: (next: Choice) => void;
  disabled: boolean;
}) {
  const toggle = (slug: string) =>
    onChange({
      ...value,
      majlis: value.majlis.includes(slug) ? value.majlis.filter((item) => item !== slug) : [...value.majlis, slug],
    });

  return (
    <fieldset className={styles.choices} disabled={disabled}>
      <legend className={styles.legend}>فكّريني بـ:</legend>
      {majlisCatalog.map((majlis) => (
        <label key={majlis.slug} className={styles.chip}>
          <input type="checkbox" checked={value.majlis.includes(majlis.slug)} onChange={() => toggle(majlis.slug)} />
          <span>
            {majlis.title}
            <small>{formatCairoSchedule(majlis.schedule)}</small>
          </span>
        </label>
      ))}
      <label className={styles.chip}>
        <input
          type="checkbox"
          checked={value.khawater}
          onChange={() => onChange({ ...value, khawater: !value.khawater })}
        />
        <span>تنبيه بالخواطر الجديدة</span>
      </label>
    </fieldset>
  );
}

export function PushOptIn({ push }: { push: PushDevice }) {
  const [choice, setChoice] = useState<Choice | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const selected = choice ?? { majlis: push.majlis, khawater: push.khawater };
  const nothingPicked = selected.majlis.length === 0 && !selected.khawater;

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

  const saveChoice = (next: Choice) => {
    setChoice(next);
    const empty = next.majlis.length === 0 && !next.khawater;
    if (push.phase === "on" && !empty) void push.saveMajlis(next.majlis, next.khawater).then(() => setChoice(null));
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
          {nothingPicked && (
            <p className={styles.note}>اختاري حاجة واحدة على الأقل، أو اقفلي التذكير خالص من تحت.</p>
          )}
          {push.notice === "welcome-sent" && (
            <p className={styles.good} role="status">
              بعتنالك تنبيه ترحيب دلوقتي ✨ لو ما ظهرش، افتحي «مجاش تنبيه؟».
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
              : "فعّلي التذكير علشان يوصلك تنبيه لطيف يوم المجلس، من غير ما يفوتك اللقاء."}
          </p>
          <MajlisChoice value={selected} onChange={saveChoice} disabled={push.busy !== null || push.phase === "checking"} />
          <button
            className={styles.primary}
            type="button"
            onClick={() => void push.enable(selected.majlis, selected.khawater)}
            disabled={push.busy !== null || push.phase === "checking" || nothingPicked}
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
