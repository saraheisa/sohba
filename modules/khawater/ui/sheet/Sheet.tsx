"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import styles from "./Sheet.module.css";

interface Props {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  /** Centered card (confirmations) instead of a bottom sheet. */
  centered?: boolean;
  role?: "dialog" | "alertdialog";
  /** Wider card on wide screens (sharing). */
  wide?: boolean;
}

/**
 * Bottom sheet on phones, centered card on wide screens. Escape and the dim backdrop
 * close it; focus moves in on open and back to where it was on close.
 */
export function Sheet({ open, onClose, label, children, centered = false, role = "dialog", wide = false }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  // Kept in a ref: callers pass a new function on every render (every keystroke in a field
  // inside the sheet), and re-running the effect would move focus away from that field.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusable = panelRef.current?.querySelector<HTMLElement>("button, a, input, textarea, select");
    (focusable ?? panelRef.current)?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className={styles.backdrop} onClick={onClose} data-khawater="">
      <div
        ref={panelRef}
        className={centered ? styles.center : styles.sheet}
        role={role}
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        data-wide={wide || undefined}
        onClick={(event) => event.stopPropagation()}
      >
        {!centered && <span className={styles.grip} aria-hidden="true" />}
        {children}
      </div>
    </div>,
    document.body,
  );
}
