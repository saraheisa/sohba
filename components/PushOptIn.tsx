"use client";

import { useState, type ReactNode } from "react";
import { majlisCatalog } from "@/data/majlis";
import { NotificationHelp } from "@/components/NotificationHelp";
import { isIos } from "@/lib/push/client";
import type { PushDevice } from "@/lib/push/use-push-device";
import { useSiteMove } from "@/lib/use-site-move";
import { formatCairoSchedule } from "@/lib/schedule";
import styles from "./PushOptIn.module.css";

interface Choice {
  majlis: string[];
  khawater: boolean;
}

const BookIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z" />
    <path d="M4 19V5" />
  </svg>
);

const MoonIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
  </svg>
);

function ChoiceRow({
  checked,
  onToggle,
  icon,
  title,
  detail,
}: {
  checked: boolean;
  onToggle: () => void;
  icon: ReactNode;
  title: string;
  detail?: string;
}) {
  return (
    <label className={styles.row}>
      <input type="checkbox" checked={checked} onChange={onToggle} />
      <span className={styles.rowCard}>
        <span className={styles.rowIcon}>{icon}</span>
        <span className={styles.rowText}>
          {title}
          {detail && <small>{detail}</small>}
        </span>
        <span className={styles.tick} aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
      </span>
    </label>
  );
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
        <ChoiceRow
          key={majlis.slug}
          checked={value.majlis.includes(majlis.slug)}
          onToggle={() => toggle(majlis.slug)}
          icon={<MoonIcon />}
          title={majlis.title}
          detail={formatCairoSchedule(majlis.schedule)}
        />
      ))}
      <ChoiceRow
        checked={value.khawater}
        onToggle={() => onChange({ ...value, khawater: !value.khawater })}
        icon={<BookIcon />}
        title="تنبيه بالخواطر الجديدة"
      />
    </fieldset>
  );
}

export function PushOptIn({ push }: { push: PushDevice }) {
  const [choice, setChoice] = useState<Choice | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const selected = choice ?? { majlis: push.majlis, khawater: push.khawater };
  const nothingPicked = selected.majlis.length === 0 && !selected.khawater;

  if (push.environment === "server" || push.phase === "server-off") return null;

  const on = push.phase === "on";
  const header = (
    <>
      <span className={on ? styles.badgeOn : styles.badge} aria-hidden="true">
        {on ? (
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        ) : (
          <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 16v-5a6 6 0 1 1 12 0v5l2 2H4l2-2z" />
            <path d="M10 20a2 2 0 0 0 4 0" />
          </svg>
        )}
      </span>
      <h2 className={styles.title} id="push-opt-in">
        تذكير المجالس 🔔
      </h2>
    </>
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

function WhyEnable() {
  return useSiteMove().arrived
    ? "فاضل خطوة واحدة: اضغطي «فعّلي التذكير» علشان ينتقل معاكِ للعنوان الجديد. اختياراتك زي ما هي."
    : "فعّلي التذكير علشان يوصلك تنبيه لطيف يوم المجلس، من غير ما يفوتك اللقاء.";
}
