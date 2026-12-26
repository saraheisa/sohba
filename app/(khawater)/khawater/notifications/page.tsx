import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { listRecentActivity } from "@/modules/khawater/application/use-cases/activity";
import { isKhawaterEnabled, khawaterDeps } from "@/modules/khawater/container";
import { whenText } from "@/modules/khawater/ui/format";
import { KhawaterOff } from "@/modules/khawater/ui/layout/KhawaterOff";
import { TopBar } from "@/modules/khawater/ui/layout/TopBar";
import pages from "@/modules/khawater/ui/layout/pages.module.css";
import styles from "@/modules/khawater/ui/detail/Notifications.module.css";

export const metadata: Metadata = { title: "التنبيهات | صُحبة", robots: { index: false } };

/** The in-app list of the two notification kinds: new khawater and today's ayah. */
export default async function NotificationsPage() {
  await connection();
  if (!isKhawaterEnabled()) return <KhawaterOff />;
  const items = await listRecentActivity(khawaterDeps());

  return (
    <main className={pages.page} data-page-shell>
      <div className={pages.column}>
        <TopBar back={{ href: "/khawater", label: "رجوع" }} title="التنبيهات" />
        {items.length === 0 ? (
          <p className={pages.muted}>لسه مفيش تنبيهات</p>
        ) : (
          <ol className={styles.list}>
            {items.map((item) => (
              <li key={item.id}>
                <Link className={styles.row} href={item.href} transitionTypes={["nav-forward"]}>
                  <span className={styles.badge} data-kind={item.kind} aria-hidden="true">
                    {item.kind === "daily-ayah" ? "✦" : item.initial}
                  </span>
                  <span className={styles.text}>
                    <span>
                      {item.kind === "daily-ayah" ? (
                        <>آية اليوم · {item.label}</>
                      ) : (
                        <>
                          <b>{item.name}</b> · خاطرة على {item.label}
                        </>
                      )}
                    </span>
                    <time className={styles.time} dateTime={item.at}>
                      {whenText(item.at)}
                    </time>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
    </main>
  );
}
