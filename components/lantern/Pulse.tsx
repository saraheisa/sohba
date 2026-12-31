import { fromNow } from "./api";
import type { PanelProps } from "./LanternRoom";
import styles from "./lantern.module.css";

/** At a glance: is anything on fire? */
export function Pulse({ overview, now }: PanelProps) {
  const tickAge = overview.lastTick ? now - Date.parse(overview.lastTick) : Infinity;
  const schedulerAwake = tickAge < 3 * 60_000;

  const tiles = [
    { icon: "👥", label: "أجهزة مشتركة", value: String(overview.totals.devices), ok: true },
    {
      icon: "⏰",
      label: "المنبّه",
      value: overview.lastTick ? (schedulerAwake ? "صاحي" : `نايم (آخر مرة ${fromNow(overview.lastTick, now)})`) : "عمره ما اشتغل",
      ok: schedulerAwake,
    },
    { icon: "🔑", label: "مفاتيح الإرسال", value: overview.pushConfigured ? "تمام" : "ناقصة", ok: overview.pushConfigured },
    { icon: "🗄️", label: "الدفتر", value: overview.store === "redis" ? "Redis" : "ملف على السيرفر", ok: true },
  ];

  return (
    <section className={`${styles.panel} ${styles.wide}`} aria-labelledby="pulse-title">
      <h2 className={styles.panelTitle} id="pulse-title">
        نبض المكان
      </h2>
      <div className={styles.tiles}>
        {tiles.map((tile) => (
          <div key={tile.label} className={styles.tile} data-ok={tile.ok ? "true" : "false"}>
            <span className={styles.tileIcon} aria-hidden="true">
              {tile.icon}
            </span>
            <span className={styles.tileValue}>{tile.value}</span>
            <span className={styles.tileLabel}>{tile.label}</span>
          </div>
        ))}
      </div>
      {overview.totals.byMajlis.length > 0 && (
        <p className={styles.note}>
          {overview.totals.byMajlis.map((item) => `${item.title}: ${item.devices}`).join(" · ")}
        </p>
      )}
      {overview.totals.move && (
        <p className={styles.note}>
          على العنوان الجديد: {overview.totals.move.moved} · لسه على القديم: {overview.totals.move.waiting}
        </p>
      )}
      {overview.totals.byLabel.length > 0 && (
        <p className={styles.fine}>{overview.totals.byLabel.map((item) => `${item.label} (${item.count})`).join(" · ")}</p>
      )}
      {!schedulerAwake && (
        <p className={styles.warning}>
          المنبّه بيشتغل كل ٣٠ ثانية طول ما السيرفر صاحي. لو السيرفر بينام، لازم cron خارجي يزور /api/notify/tick كل دقيقة.
        </p>
      )}
      {overview.issues.map((issue) => (
        <p key={issue.message} className={issue.level === "error" ? styles.error : styles.warning}>
          {issue.message}
        </p>
      ))}
    </section>
  );
}
