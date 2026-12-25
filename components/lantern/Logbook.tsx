import type { DispatchSource } from "@/lib/push/types";
import { fromNow } from "./api";
import type { PanelProps } from "./LanternRoom";
import styles from "./lantern.module.css";

const sourceIcon: Record<DispatchSource, string> = {
  scheduler: "⏰",
  broadcast: "📣",
  "device-test": "🧪",
  khawater: "📖",
};

export function Logbook({ overview, now }: PanelProps) {
  return (
    <section className={`${styles.panel} ${styles.wide}`} aria-labelledby="logbook-title">
      <h2 className={styles.panelTitle} id="logbook-title">
        دفتر الأحوال 📒
      </h2>
      {overview.logs.length === 0 ? (
        <p className={styles.note}>الدفتر فاضي. يا هدوء الليل 🌙</p>
      ) : (
        <ul className={styles.list}>
          {overview.logs.map((log) => (
            <li key={log.id} data-ok={log.failed === 0 ? "true" : "false"}>
              <strong>
                {sourceIcon[log.source]} {log.label}
              </strong>
              <span>
                {fromNow(log.at, now)} · {log.audience} · وصل {log.sent}
                {log.failed > 0 && ` · فشل ${log.failed}`}
                {log.removed > 0 && ` · اتشال ${log.removed} اشتراك منتهي`}
              </span>
              {log.errors.length > 0 && <code className={styles.code}>{log.errors.join("\n")}</code>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
