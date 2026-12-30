"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ANONYMOUS_NAME, initialOf, NAME_MAX } from "../../domain/author";
import { type AyahRange, rangesLabel } from "../../domain/ayah-range";
import { BODY_MAX } from "../../domain/khatera";
import type { Verse } from "../../domain/verse";
import type { KhateraView } from "../../application/views";
import { errorText, khawaterApi } from "../client-api";
import { toArabicNumber } from "../format";
import { BackIcon, ShareIcon } from "../icons";
import { ShareSheet } from "../share/ShareSheet";
import { Sheet } from "../sheet/Sheet";
import { TopBar } from "../layout/TopBar";
import { useWide } from "../use-wide";
import { AyahPicker } from "./AyahPicker";
import { Turnstile } from "./Turnstile";
import styles from "./Compose.module.css";

export type ComposeStart =
  | { mode: "new"; ranges: AyahRange[] }
  | { mode: "edit"; shortId: string; ranges: AyahRange[]; body: string; displayName: string | null };

interface Props {
  start: ComposeStart;
  dailyRange: AyahRange | null;
  lastName: string | null;
  turnstileSiteKey: string | null;
}

const DRAFT_KEY = "sohba-khatera-draft";

/** True to what is kept: publishing records the browser, device and IP in «السجل» (team only). */
const PRIVACY_LINE = "بنحتفظ مع الخاطرة بنوع المتصفح والجهاز وعنوان IP، حتى لو من غير اسم. بتظهر لفريق صُحبة بس.";

function readDraft(): string {
  try {
    return window.localStorage.getItem(DRAFT_KEY) ?? "";
  } catch {
    return "";
  }
}

function saveDraft(body: string) {
  try {
    if (body) window.localStorage.setItem(DRAFT_KEY, body);
    else window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* private mode */
  }
}

/** Pick ayat → write → name or anonymous → published. Also edits her own khatera. */
export function ComposeFlow({ start, dailyRange, lastName, turnstileSiteKey }: Props) {
  const router = useRouter();
  const editing = start.mode === "edit";
  const [step, setStep] = useState<"pick" | "write" | "done">(start.ranges.length > 0 ? "write" : "pick");
  const [ranges, setRanges] = useState<AyahRange[]>(start.ranges);
  const [verses, setVerses] = useState<Verse[]>([]);
  const [body, setBody] = useState(editing ? start.body : "");
  const [named, setNamed] = useState(editing ? start.displayName !== null : true);
  const [name, setName] = useState((editing ? start.displayName : lastName) ?? "");
  const [sheet, setSheet] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [published, setPublished] = useState<KhateraView | null>(null);
  const [sharing, setSharing] = useState(false);
  const wide = useWide();

  useEffect(() => {
    if (!editing && step === "write") saveDraft(body);
  }, [body, editing, step]);

  // The chosen ayat, shown above the text box.
  useEffect(() => {
    if (ranges.length === 0) return;
    let cancelled = false;
    Promise.all(ranges.map((range) => khawaterApi.verses(`${range.surah}:${range.from}-${range.to}`)))
      .then((results) => {
        if (!cancelled) setVerses(results.flatMap((result) => result.verses));
      })
      .catch(() => {
        if (!cancelled) setVerses([]);
      });
    return () => {
      cancelled = true;
    };
  }, [ranges]);

  const onToken = useCallback((value: string | null) => setToken(value), []);

  const displayName = named ? name.trim() || null : null;
  const shownName = displayName ?? ANONYMOUS_NAME;
  const tooShortName = named && name.trim().length > 0 && name.trim().length < 2;

  async function publish() {
    setBusy(true);
    setError("");
    try {
      if (editing) {
        await khawaterApi.edit(start.shortId, { ranges, body, displayName });
        router.push(`/k/${start.shortId}`);
        router.refresh();
        return;
      }
      const { khatera } = await khawaterApi.publish({ ranges, body, displayName, humanToken: token });
      saveDraft("");
      setPublished(khatera);
      setSheet(false);
      setStep("done");
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setBusy(false);
    }
  }

  const pickedOnDesk = useCallback(
    (chosen: AyahRange[]) => {
      setRanges(chosen);
      if (!editing && !body) setBody(readDraft());
    },
    // Only the first pick pulls in a saved draft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editing],
  );

  // Wide screens: the desktop design puts picking, writing and a live preview on one page.
  if (wide && step !== "done") {
    const length = body.trim().length;
    return (
      <main className={styles.desk} data-page-shell>
        <TopBar back={{ href: "/khawater", label: "رجوع" }} title={editing ? "تعديل الخاطرة" : "خاطرة جديدة"} />
        <div className={styles.deskGrid}>
          <AyahPicker
            initial={ranges}
            dailyRange={dailyRange}
            embedded
            onChange={pickedOnDesk}
            onClose={() => router.push("/khawater")}
            onNext={() => undefined}
          />

          <section className={styles.deskWrite} aria-label="خاطرتك">
            <label className={styles.deskField}>
              <span className={styles.srOnly}>إيه اللي وصلك من الآية؟</span>
              <textarea
                className={styles.deskTextarea}
                maxLength={BODY_MAX}
                placeholder="إيه اللي وصلك من الآية؟"
                value={body}
                onChange={(event) => setBody(event.target.value)}
              />
              <span className={styles.counter} data-over={length > BODY_MAX}>
                {toArabicNumber(length)} / {toArabicNumber(BODY_MAX)}
              </span>
            </label>
            <div className={styles.deskWho} role="radiogroup" aria-label="الاسم">
              <button type="button" role="radio" aria-checked={named} className={styles.pill} onClick={() => setNamed(true)}>
                باسمي
              </button>
              <button type="button" role="radio" aria-checked={!named} className={styles.pill} onClick={() => setNamed(false)}>
                من غير اسم
              </button>
              {named && (
                <input
                  className={styles.deskName}
                  aria-label="الاسم"
                  value={name}
                  maxLength={NAME_MAX}
                  autoComplete="given-name"
                  onChange={(event) => setName(event.target.value)}
                />
              )}
            </div>
            {turnstileSiteKey && !editing && <Turnstile siteKey={turnstileSiteKey} onToken={onToken} />}
            {error && <p className={styles.error}>{error}</p>}
            <button
              type="button"
              className={styles.deskPublish}
              disabled={
                ranges.length === 0 || length < 10 || busy || tooShortName || (Boolean(turnstileSiteKey) && !token && !editing)
              }
              onClick={() => void publish()}
            >
              {busy ? "بننشر…" : editing ? "احفظي التعديل" : "انشري الخاطرة"}
            </button>
            {!editing && <p className={styles.privacy}>{PRIVACY_LINE}</p>}
          </section>

          <aside className={styles.deskPreview} aria-label="معاينة">
            <div className={styles.deskPanel}>
              <span>{ranges.length > 0 ? rangesLabel(ranges) : "اختاري آية أو أكتر"}</span>
              <p translate="no">{verses.map((verse) => `${verse.text} ﴿${toArabicNumber(verse.ayah)}﴾`).join(" ")}</p>
            </div>
            <p className={styles.deskBody}>{body.trim() || "خاطرتك هتظهر هنا"}</p>
            <span className={styles.deskAuthor}>
              <span className={styles.avatar} data-anon={!displayName}>
                {initialOf(displayName)}
              </span>
              {shownName}
            </span>
          </aside>
        </div>
      </main>
    );
  }

  if (step === "pick") {
    return (
      <AyahPicker
        initial={ranges}
        dailyRange={dailyRange}
        onClose={() => router.push("/khawater")}
        onNext={(chosen) => {
          setRanges(chosen);
          // A draft survives a closed tab.
          if (!editing && !body) setBody(readDraft());
          setStep("write");
        }}
      />
    );
  }

  if (step === "done" && published) {
    const pending = published.status === "pending";
    return (
      <div className={`${styles.screen} ${styles.doneScreen}`} data-page-shell>
        <div className={styles.burst} aria-hidden="true">
          {Array.from({ length: 8 }, (_, index) => (
            <span key={index} style={{ rotate: `${index * 45}deg` }} />
          ))}
          <span className={styles.burstCheck}>✓</span>
        </div>
        <h1 className={styles.doneTitle}>{pending ? "وصلتنا خاطرتك" : "اتنشرت خاطرتك"}</h1>
        {pending && <p className={styles.note}>هتظهر للكل بعد المراجعة</p>}
        <article className={styles.mini}>
          <div className={styles.miniPanel}>
            <span>{published.label}</span>
            <p translate="no">{verses.map((verse) => verse.text).join(" ")}</p>
          </div>
          <p className={styles.miniBody}>{published.body}</p>
        </article>
        {!pending && (
          <button type="button" className={styles.publish} onClick={() => setSharing(true)}>
            <ShareIcon size={18} />
            شاركيها
          </button>
        )}
        <Link className={styles.ghost} href={`/k/${published.shortId}`} transitionTypes={["nav-forward"]}>
          خاطرتي
        </Link>
        <Link className={styles.ghost} href="/khawater" transitionTypes={["nav-back"]}>
          رجوع لخواطر
        </Link>
        <ShareSheet
          item={
            sharing
              ? {
                  shortId: published.shortId,
                  name: published.name,
                  label: published.label,
                  ayahPreview: verses.map((verse) => verse.text).join(" "),
                  body: published.body,
                }
              : null
          }
          onClose={() => setSharing(false)}
        />
      </div>
    );
  }

  const length = body.trim().length;

  return (
    <div className={styles.screen} data-page-shell>
      <header className={styles.header}>
        <button type="button" className={styles.iconButton} onClick={() => setStep("pick")} aria-label="رجوع">
          <BackIcon />
        </button>
        <h1 className={styles.title}>{editing ? "تعديل الخاطرة" : "خاطرة جديدة"}</h1>
        <span className={styles.spacer} />
      </header>

      <main className={styles.writeBody}>
        <section className={styles.chosen}>
          <div className={styles.chosenHead}>
            <span>{rangesLabel(ranges)}</span>
            <button type="button" className={styles.linkButton} onClick={() => setStep("pick")}>
              تعديل الآيات
            </button>
          </div>
          <p className={styles.chosenAyah} translate="no">
            {verses.map((verse) => `${verse.text} ﴿${toArabicNumber(verse.ayah)}﴾`).join(" ")}
          </p>
        </section>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>إيه اللي وصلك من الآية؟</span>
          <textarea
            className={styles.textarea}
            rows={7}
            maxLength={BODY_MAX}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
          <span className={styles.counter} data-over={length > BODY_MAX}>
            {toArabicNumber(length)} / {toArabicNumber(BODY_MAX)}
          </span>
        </label>
        {error && !sheet && <p className={styles.error}>{error}</p>}
      </main>

      <footer className={styles.footerColumn}>
        <button type="button" className={styles.who} onClick={() => setSheet(true)}>
          <span>
            هتنشري باسم: <b>{shownName}</b>
          </span>
          <span className={styles.change}>غيري</span>
        </button>
        <button
          type="button"
          className={styles.publish}
          disabled={length < 10 || busy}
          onClick={() => (editing ? void publish() : setSheet(true))}
        >
          {editing ? "احفظي التعديل" : "انشري الخاطرة"}
        </button>
      </footer>

      <Sheet open={sheet} onClose={() => setSheet(false)} label="تنشريها باسمك؟">
        <h2 className={styles.sheetTitle}>تنشريها باسمك؟</h2>
        <div className={styles.options} role="radiogroup" aria-label="طريقة النشر">
          <button type="button" role="radio" aria-checked={named} className={styles.option} onClick={() => setNamed(true)}>
            باسمي
          </button>
          <button type="button" role="radio" aria-checked={!named} className={styles.option} onClick={() => setNamed(false)}>
            من غير اسم
          </button>
        </div>
        {named && (
          <label className={styles.field}>
            <span className={styles.fieldLabel}>الاسم</span>
            <input
              className={styles.input}
              value={name}
              maxLength={NAME_MAX}
              autoComplete="given-name"
              onChange={(event) => setName(event.target.value)}
            />
          </label>
        )}
        <div className={styles.preview}>
          <span className={styles.avatar} data-anon={!displayName}>
            {initialOf(displayName)}
          </span>
          <b>{shownName}</b>
        </div>
        {turnstileSiteKey && !editing && <Turnstile siteKey={turnstileSiteKey} onToken={onToken} />}
        {error && <p className={styles.error}>{error}</p>}
        <button
          type="button"
          className={styles.publish}
          disabled={busy || tooShortName || (Boolean(turnstileSiteKey) && !token && !editing)}
          onClick={() => void publish()}
        >
          {busy ? "بننشر…" : editing ? "احفظي التعديل" : "انشري الخاطرة"}
        </button>
        {!editing && <p className={styles.privacy}>{PRIVACY_LINE}</p>}
      </Sheet>
    </div>
  );
}
