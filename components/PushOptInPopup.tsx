"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PushOptIn } from "@/components/PushOptIn";
import { usePushDevice } from "@/lib/push/use-push-device";
import { useSiteMove } from "@/lib/use-site-move";
import styles from "./PushOptInPopup.module.css";

const DISMISS_KEY = "sohba-push-popup-dismissed";

function subscribeToNothing() {
  return () => {};
}

function wasDismissed(): boolean {
  try {
    return window.localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberDismissed() {
  try {
    window.localStorage.setItem(DISMISS_KEY, "1");
  } catch {
    /* private mode */
  }
}

export function PushOptInPopup() {
  const push = usePushDevice();
  const move = useSiteMove();
  const closeRef = useRef<HTMLButtonElement>(null);
  const dismissed = useSyncExternalStore(subscribeToNothing, wasDismissed, () => true);
  const [open, setOpen] = useState(false);
  const [autoOpened, setAutoOpened] = useState(false);

  // On the old address only members who already have reminders see this; nobody new starts there.
  const leaving = move.status !== "home" && push.phase !== "on" && !open;
  const available = push.environment !== "server" && push.phase !== "server-off" && !leaving;
  const readyToPrompt =
    available &&
    (!dismissed || move.arrived || push.notice === "moved") &&
    push.phase !== "checking" &&
    (push.phase !== "on" || push.notice === "moved") &&
    (push.environment === "supported" ||
      push.environment === "ios-needs-install" ||
      push.environment === "in-app-browser");

  if (readyToPrompt && !autoOpened) {
    setAutoOpened(true);
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function close() {
    rememberDismissed();
    setOpen(false);
  }

  if (!available) return null;

  const triggerLabel = push.phase === "on" ? "التذكير شغال 🔔" : "تذكير المجالس 🔔";

  return (
    <>
      <button className={styles.trigger} type="button" onClick={() => setOpen(true)}>
        {triggerLabel}
      </button>

      {open && (
        <div className={styles.overlay} onClick={close}>
          <div
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="push-opt-in"
            onClick={(event) => event.stopPropagation()}
          >
            <button ref={closeRef} className={styles.close} type="button" onClick={close} aria-label="إغلاق">
              ×
            </button>
            <div className={styles.body}>
              <PushOptIn push={push} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
