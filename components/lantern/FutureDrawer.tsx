import styles from "./lantern.module.css";

/**
 * Placeholder for the next admin tool. To add one: make a panel component that takes
 * PanelProps, put its server route under app/api/lantern/ behind guardAdmin(), and
 * render it in LanternRoom's grid.
 */
export function FutureDrawer() {
  return (
    <section className={`${styles.panel} ${styles.drawer}`} aria-labelledby="drawer-title">
      <h2 className={styles.panelTitle} id="drawer-title">
        الدُّرج اللي لسه 🗃️
      </h2>
      <p className={styles.note}>محجوز لأدوات جاية. حاليًا فيه قطة نايمة، ومفتاح مش عارفين بتاع إيه.</p>
      <p className={styles.cat} aria-hidden="true">
        🐈‍⬛ 💤 🗝️
      </p>
    </section>
  );
}
