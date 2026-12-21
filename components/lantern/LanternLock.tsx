"use client";

import { useState, type FormEvent } from "react";
import { LanternIllustration } from "@/components/LanternIllustration";
import { LanternError, lanternApi, lanternErrorText } from "./api";
import styles from "./lantern.module.css";

const wrongGuesses = [
  "لأ، دي مش هي 🙈",
  "الفانوس بصّلك بصّة مش مقتنعة.",
  "قرّبتي… أو يمكن لأ خالص.",
  "حتى القطة عارفة إنها غلط 🐈",
  "آخر محاولة قبل ما الفانوس يزعل.",
];

export function LanternLock({ configured, onUnlocked }: { configured: boolean; onUnlocked: () => void }) {
  const [password, setPassword] = useState("");
  const [misses, setMisses] = useState(0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function unlock(event: FormEvent) {
    event.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setMessage("");
    try {
      await lanternApi.unlock(password);
      setPassword("");
      onUnlocked();
    } catch (error) {
      if (error instanceof LanternError && error.code === "wrong-password") {
        setMessage(wrongGuesses[misses % wrongGuesses.length] ?? "");
        setMisses((value) => value + 1);
      } else if (error instanceof LanternError && error.code === "slow-down") {
        setMessage("الفانوس تعب من التخمين. ارتاحي ربع ساعة واشربي شاي ☕");
      } else {
        setMessage(lanternErrorText(error));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.lock}>
      <LanternIllustration lit={false} className={styles.lockArt} />
      <h1 className={styles.title}>ركن الفانوس</h1>
      <p className={styles.lead}>
        إنتِ لقيتي الباب السري 🤫
        <br />
        قولي كلمة السر، والفانوس ينوّر.
      </p>
      {configured ? (
        <form className={styles.lockForm} onSubmit={(event) => void unlock(event)}>
          <label className={styles.srOnly} htmlFor="lantern-password">
            كلمة السر
          </label>
          <input
            id="lantern-password"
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
            {busy ? "بنولّع…" : "نوّري الفانوس"}
          </button>
          {message && (
            <p className={styles.error} role="alert">
              {message}
            </p>
          )}
        </form>
      ) : (
        <p className={styles.note}>الباب ده لسه ملوش مفتاح. حطّي NOTIFY_ADMIN_PASSWORD (٨ حروف على الأقل) في إعدادات السيرفر.</p>
      )}
    </div>
  );
}
