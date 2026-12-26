import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { getFeed } from "@/modules/khawater/application/use-cases/read-khawater";
import { isKhawaterEnabled, khawaterDeps } from "@/modules/khawater/container";
import { SwipeDeck, type DeckSort } from "@/modules/khawater/ui/deck/SwipeDeck";
import { BellIcon, PlusIcon } from "@/modules/khawater/ui/icons";
import { TopBar } from "@/modules/khawater/ui/layout/TopBar";
import { KhawaterOff } from "@/modules/khawater/ui/layout/KhawaterOff";
import styles from "@/modules/khawater/ui/layout/pages.module.css";

export const metadata: Metadata = {
  title: "خواطر | صُحبة",
  description: "خواطر الصُحبة على آيات القرآن",
  alternates: { canonical: "/khawater" },
};

const sorts: DeckSort[] = ["latest", "loved", "today"];

export default async function KhawaterPage({ searchParams }: { searchParams: Promise<{ sort?: string }> }) {
  // Always per request: the feature switch and the data depend on runtime settings.
  await connection();
  if (!isKhawaterEnabled()) return <KhawaterOff />;
  const requested = (await searchParams).sort;
  const sort: DeckSort = sorts.includes(requested as DeckSort) ? (requested as DeckSort) : "latest";
  const initial = await getFeed(khawaterDeps(), { sort });

  return (
    <main className={styles.page} data-page-shell>
      <div className={styles.column} data-wide>
        <TopBar
          back={{ href: "/", label: "الرئيسية" }}
          title="خواطر"
          big
          end={
            <>
              <Link href="/khawater/notifications" aria-label="التنبيهات" transitionTypes={["nav-forward"]}>
                <BellIcon size={20} />
              </Link>
              <Link href="/khawater/new" aria-label="خاطرة جديدة" data-solid transitionTypes={["nav-forward"]}>
                <PlusIcon />
              </Link>
            </>
          }
        />
        <SwipeDeck initial={initial} initialSort={sort} />
      </div>
    </main>
  );
}
