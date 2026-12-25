"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import styles from "./sijill.module.css";

/** Password door for «السجل». On success the server page re-renders with the record. */
export function SijillLock({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function unlock(event: FormEvent) {
    event.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/sijill/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (response.ok) {
        setPassword("");
        router.refresh();
        return;
      }
      setMessage(
        data.error === "wrong-password"
          ? "كلمة السر غير صحيحة."
          : data.error === "slow-down"
            ? "محاولات كثيرة. حاولي بعد ربع ساعة."
            : "تعذّر الدخول. حاولي مرة أخرى.",
      );
    } catch {
      setMessage("لا يوجد اتصال بالإنترنت.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.lock}>
      <h1 className={styles.title}>السجل</h1>
      {configured ? (
        <form className={styles.lockForm} onSubmit={(event) => void unlock(event)}>
          <label className={styles.srOnly} htmlFor="sijill-password">
            كلمة السر
          </label>
          <input
            id="sijill-password"
            className={styles.input}
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            placeholder="كلمة السر"
            dir="auto"
            required
          />
          <button className={styles.primary} type="submit" disabled={busy || !password}>
            {busy ? "لحظة…" : "دخول"}
          </button>
          {message && (
            <p className={styles.error} role="alert">
              {message}
            </p>
          )}
        </form>
      ) : (
        <p className={styles.note}>
          الصفحة تحتاج SIJILL_PASSWORD (٨ حروف على الأقل، ومختلفة عن كلمة سر الفانوس) في إعدادات السيرفر.
        </p>
      )}
    </div>
  );
}

export function SijillLeave() {
  const router = useRouter();
  return (
    <button
      type="button"
      className={styles.quiet}
      onClick={() =>
        void fetch("/api/sijill/session", { method: "DELETE" }).finally(() => router.refresh())
      }
    >
      خروج
    </button>
  );
}
