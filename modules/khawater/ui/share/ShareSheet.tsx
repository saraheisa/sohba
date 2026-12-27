"use client";

import { useState } from "react";
import { khawaterApi } from "../client-api";
import { CheckIcon, CloseIcon, ShareIcon } from "../icons";
import { Sheet } from "../sheet/Sheet";
import { drawKhateraImage, type ImageShape, saveBlob } from "./khatera-image";
import styles from "./ShareSheet.module.css";

export interface Shareable {
  shortId: string;
  name: string;
  label: string;
  ayahPreview: string;
  /** The khatera itself, for the story and photo pictures. */
  body: string;
}

export function shareUrl(shortId: string): string {
  return `${window.location.origin}/k/${shortId}`;
}

function shareText(item: Shareable): string {
  return `خاطرة ${item.name} على ${item.label}`;
}

/** Copy link, WhatsApp, or the phone's own share sheet (Web Share API) where available. */
export function ShareSheet({ item, onClose }: { item: Shareable | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const [making, setMaking] = useState<ImageShape | null>(null);
  const [imageError, setImageError] = useState(false);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  if (!item) return null;
  const url = shareUrl(item.shortId);

  async function copy() {
    if (!item) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      void khawaterApi.share(item.shortId, "copy");
      setTimeout(() => setCopied(false), 2_000);
    } catch {
      window.prompt("انسخي الرابط", url);
    }
  }

  async function nativeShare() {
    if (!item) return;
    try {
      await navigator.share({ title: "خواطر صُحبة", text: shareText(item), url });
      void khawaterApi.share(item.shortId, "native");
    } catch {
      /* she closed the share sheet */
    }
  }

  async function picture(shape: ImageShape) {
    if (!item || making) return;
    setMaking(shape);
    setImageError(false);
    try {
      const blob = await drawKhateraImage(
        { label: item.label, ayah: item.ayahPreview, body: item.body, name: item.name, link: url.replace(/^https?:\/\//, "") },
        shape,
      );
      const filename = `khatera-${item.shortId}${shape === "story" ? "-story" : ""}.png`;
      const file = new File([blob], filename, { type: "image/png" });
      // A story goes to the phone's share sheet (Instagram, WhatsApp status) where it can.
      if (shape === "story" && navigator.canShare?.({ files: [file] })) {
        try {
          // Files only: with a title too, some phones hand over two items, so «نسخ»
          // copied the picture twice.
          await navigator.share({ files: [file] });
        } catch (error) {
          if ((error as Error).name === "AbortError") return;
          saveBlob(blob, filename);
        }
      } else {
        saveBlob(blob, filename);
      }
      void khawaterApi.share(item.shortId, shape === "story" ? "story" : "download");
    } catch {
      setImageError(true);
    } finally {
      setMaking(null);
    }
  }

  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${shareText(item)}\n${url}`)}`;

  return (
    <Sheet open onClose={onClose} label="مشاركة" wide>
      <div className={styles.deskHead}>
        <h2 className={styles.title}>مشاركة</h2>
        <button type="button" className={styles.x} onClick={onClose} aria-label="إغلاق">
          <CloseIcon size={18} />
        </button>
      </div>
      <div className={styles.preview}>
        <span className={styles.top}>
          <span className={styles.brand}>خواطر صُحبة</span>
          <span className={styles.ref}>{item.label}</span>
        </span>
        <p className={styles.ayah} translate="no">
          {item.ayahPreview}
        </p>
        <span className={styles.by}>خاطرة {item.name}</span>
      </div>
      <div className={styles.linkRow}>
        <span dir="ltr" className={styles.url}>
          {url.replace(/^https?:\/\//, "")}
        </span>
        <button type="button" onClick={() => void copy()}>
          {copied ? "اتنسخ ✓" : "نسخ الرابط"}
        </button>
      </div>
      <div className={styles.actions}>
        <a
          className={styles.action}
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => void khawaterApi.share(item.shortId, "whatsapp")}
        >
          <span className={styles.tile} data-tone="whatsapp" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3.9 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2.1.7 2.8.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.2-.3-.2-.5-.3z" />
            </svg>
          </span>
          واتساب
        </a>
        <button type="button" className={styles.action} data-phone-only="" onClick={() => void copy()}>
          <span className={styles.tile} aria-hidden="true">
            {copied ? (
              <CheckIcon size={20} />
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
              </svg>
            )}
          </span>
          {copied ? "اتنسخ" : "نسخ الرابط"}
        </button>
        {canShare && (
          <button type="button" className={styles.action} data-phone-only="" onClick={() => void nativeShare()}>
            <span className={styles.tile} aria-hidden="true">
              <ShareIcon size={20} />
            </span>
            المزيد
          </button>
        )}
        <button type="button" className={styles.action} onClick={() => void picture("story")} disabled={making !== null}>
          <span className={styles.tile} data-tone="story" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <rect x="6" y="2.5" width="12" height="19" rx="3" />
              <circle cx="12" cy="10" r="2.6" />
              <path d="M9 16h6" />
            </svg>
          </span>
          {making === "story" ? "لحظة…" : "ستوري"}
        </button>
        <button type="button" className={styles.action} onClick={() => void picture("photo")} disabled={making !== null}>
          <span className={styles.tile} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12M7 10l5 5 5-5M4 19h16" />
            </svg>
          </span>
          {making === "photo" ? "لحظة…" : "حفظ صورة"}
        </button>
      </div>
      {imageError && (
        <p className={styles.error} role="alert">
          ما قدرناش نعمل الصورة. جرّبي تاني.
        </p>
      )}
      <button type="button" className={styles.close} onClick={onClose}>
        إغلاق
      </button>
    </Sheet>
  );
}
