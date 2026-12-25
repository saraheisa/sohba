import type { Metadata } from "next";
import { connection } from "next/server";
import { SijillLeave, SijillLock } from "@/components/sijill/SijillLock";
import { SijillTable } from "@/components/sijill/SijillTable";
import styles from "@/components/sijill/sijill.module.css";
import { sijill } from "@/lib/admin/sijill";
import { listTrail } from "@/modules/khawater/application/use-cases/trail";
import { isKhawaterEnabled, khawaterDeps } from "@/modules/khawater/container";

export const metadata: Metadata = {
  title: "السجل",
  robots: { index: false, follow: false, nocache: true },
};

/** Second secret page: who posted khawater and who reported them, by device and IP. */
export default async function SijillPage() {
  await connection();
  const unlocked = await sijill.isUnlocked();

  return (
    <main className="page-shell" data-page-shell>
      <div className="page-content page-content-wide">
        {unlocked ? (
          <>
            <header className={styles.header}>
              <h1 className={styles.title}>السجل</h1>
              <SijillLeave />
            </header>
            <p className={styles.note}>آخر ٢٠٠ عملية: من نشر خاطرة ومن أبلغ عنها، مع الجهاز وعنوان IP.</p>
            {isKhawaterEnabled() ? <SijillTable rows={await listTrail(khawaterDeps())} /> : <p className={styles.note}>خواطر غير مفعّلة.</p>}
          </>
        ) : (
          <SijillLock configured={sijill.configured()} />
        )}
      </div>
    </main>
  );
}
