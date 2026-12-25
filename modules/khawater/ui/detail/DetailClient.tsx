"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { REPORT_REASONS, type ReportReason } from "../../domain/report";
import { errorText, khawaterApi } from "../client-api";
import { toArabicNumber } from "../format";
import { CheckIcon, EditIcon, FlagIcon, MoreIcon, ShareIcon, TrashIcon } from "../icons";
import { LoveButton } from "../love/LoveButton";
import { ShareSheet, shareUrl, type Shareable } from "../share/ShareSheet";
import { Sheet } from "../sheet/Sheet";
import styles from "./Detail.module.css";

/** «إبلاغ» for others' khawater, «تعديل / حذف» for her own. Sits in the top bar. */
export function DetailMenu({ shortId, isOwner }: { shortId: string; isOwner: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={isOwner ? "خيارات خاطرتي" : "إبلاغ"}>
        {isOwner ? <MoreIcon /> : <FlagIcon />}
      </button>
      {isOwner ? (
        <OwnMenu shortId={shortId} open={open} onClose={() => setOpen(false)} />
      ) : (
        <ReportSheet shortId={shortId} open={open} onClose={() => setOpen(false)} />
      )}
    </>
  );
}

function ReportSheet({ shortId, open, onClose }: { shortId: string; open: boolean; onClose: () => void }) {
  const [reason, setReason] = useState<ReportReason>("inappropriate");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function send() {
    setState("sending");
    setError("");
    try {
      await khawaterApi.report(shortId, reason);
      setState("sent");
    } catch (failure) {
      setError(errorText(failure));
      setState("idle");
    }
  }

  const close = () => {
    onClose();
    setTimeout(() => setState("idle"), 300);
  };

  return (
    <Sheet open={open} onClose={close} label="إبلاغ">
      {state === "sent" ? (
        <div className={styles.done}>
          <span className={styles.doneMark}>
            <CheckIcon size={28} />
          </span>
          <h2 className={styles.sheetTitle}>وصلنا البلاغ</h2>
          <button type="button" className={styles.primaryButton} onClick={close}>
            تمام
          </button>
        </div>
      ) : (
        <>
          <h2 className={styles.sheetTitle}>إبلاغ</h2>
          <div className={styles.reasons} role="radiogroup" aria-label="السبب">
            {(Object.keys(REPORT_REASONS) as ReportReason[]).map((key) => (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={reason === key}
                className={styles.reason}
                onClick={() => setReason(key)}
              >
                {REPORT_REASONS[key]}
              </button>
            ))}
          </div>
          {error && <p className={styles.error}>{error}</p>}
          <button type="button" className={styles.primaryButton} onClick={() => void send()} disabled={state === "sending"}>
            إرسال
          </button>
        </>
      )}
    </Sheet>
  );
}

function OwnMenu({ shortId, open, onClose }: { shortId: string; open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    try {
      await khawaterApi.remove(shortId);
      router.replace("/khawater");
      router.refresh();
    } catch (failure) {
      setError(errorText(failure));
      setBusy(false);
    }
  }

  return (
    <>
      <Sheet open={open && !confirming} onClose={onClose} label="خيارات خاطرتي">
        <Link className={styles.menuRow} href={`/khawater/new?edit=${shortId}`} transitionTypes={["nav-forward"]}>
          <EditIcon />
          تعديل
        </Link>
        <button type="button" className={styles.menuRow} data-danger onClick={() => setConfirming(true)}>
          <TrashIcon />
          حذف
        </button>
        <button type="button" className={styles.cancel} onClick={onClose}>
          إلغاء
        </button>
      </Sheet>
      <Sheet
        open={open && confirming}
        onClose={() => setConfirming(false)}
        label="تحذفي الخاطرة؟"
        centered
        role="alertdialog"
      >
        <span className={styles.dangerMark} aria-hidden="true">
          <TrashIcon size={26} />
        </span>
        <h2 className={styles.sheetTitle}>تحذفي الخاطرة؟</h2>
        {error && <p className={styles.error}>{error}</p>}
        <div className={styles.confirmRow}>
          <button type="button" className={styles.secondaryButton} onClick={() => setConfirming(false)}>
            لا
          </button>
          <button type="button" className={styles.dangerButton} onClick={() => void remove()} disabled={busy}>
            حذف
          </button>
        </div>
      </Sheet>
    </>
  );
}

/** The big «وصلتني» with the running total and «وصلتهم». */
export function LoveCard({ shortId, count, mine }: { shortId: string; count: number; mine: number }) {
  const [total, setTotal] = useState(count);
  return (
    <div className={styles.loveCard}>
      <LoveButton shortId={shortId} count={count} mine={mine} variant="big" onCount={setTotal} />
      <span className={styles.loveText}>
        <span className={styles.loveTotal}>{toArabicNumber(total)}</span>
        <span className={styles.loveLabel}>وصلتهم</span>
      </span>
    </div>
  );
}

/** Link, WhatsApp and «المزيد» under a khatera. */
export function ShareRow({ item }: { item: Shareable }) {
  const [copied, setCopied] = useState(false);
  const [sheet, setSheet] = useState(false);
  const path = `/k/${item.shortId}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl(item.shortId));
      setCopied(true);
      void khawaterApi.share(item.shortId, "copy");
      setTimeout(() => setCopied(false), 2_000);
    } catch {
      setSheet(true);
    }
  }

  return (
    <section className={styles.shareRow} aria-label="مشاركة">
      <div className={styles.link}>
        <span dir="ltr" className={styles.url}>
          sohba.onrender.com{path}
        </span>
        <button type="button" onClick={() => void copy()}>
          {copied ? "اتنسخ ✓" : "نسخ الرابط"}
        </button>
      </div>
      <button type="button" className={styles.shareMore} onClick={() => setSheet(true)}>
        <ShareIcon size={18} />
        مشاركة
      </button>
      <ShareSheet item={sheet ? item : null} onClose={() => setSheet(false)} />
    </section>
  );
}

/** Floating bar on the full-page long ayah: «وصلتني» and share. */
export function FloatingBar({ item, count, mine }: { item: Shareable; count: number; mine: number }) {
  const [sheet, setSheet] = useState(false);
  return (
    <div className={styles.floating}>
      <LoveButton shortId={item.shortId} count={count} mine={mine} variant="bar" />
      <button type="button" className={styles.floatingShare} onClick={() => setSheet(true)}>
        <ShareIcon size={18} />
        مشاركة
      </button>
      <ShareSheet item={sheet ? item : null} onClose={() => setSheet(false)} />
    </div>
  );
}
