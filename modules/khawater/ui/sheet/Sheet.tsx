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
}

/**
 * Bottom sheet on phones, centered card on wide screens. Escape and the dim backdrop
 * close it; focus moves in on open and back to where it was on close.
 */
export function Sheet({ open, onClose, label, children, centered = false, role = "dialog" }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusable = panelRef.current?.querySelector<HTMLElement>("button, a, input, textarea, select");
    (focusable ?? panelRef.current)?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className={styles.backdrop} onClick={onClose}>
      <div
        ref={panelRef}
        className={centered ? styles.center : styles.sheet}
        role={role}
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        {!centered && <span className={styles.grip} aria-hidden="true" />}
        {children}
      </div>
    </div>,
    document.body,
  );
}
