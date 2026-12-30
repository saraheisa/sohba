import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { getDailyAyah } from "@/modules/khawater/application/use-cases/daily-ayah";
import { getFeed } from "@/modules/khawater/application/use-cases/read-khawater";
import { rangeKey, rangeLabel } from "@/modules/khawater/domain/ayah-range";
import { trackFrom } from "@/modules/khawater/ui/audio/tracks";
import { TodayBanner } from "@/modules/khawater/ui/deck/TodayBanner";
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
  const deps = khawaterDeps();
  const [initial, daily] = await Promise.all([getFeed(deps, { sort }), getDailyAyah(deps).catch(() => null)]);
  const dailyLabel = daily ? rangeLabel(daily.range) : "";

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
                <span data-desk-label="">خاطرة جديدة</span>
              </Link>
            </>
          }
        />
        {daily && (
          <TodayBanner
            label={dailyLabel}
            reciter={daily.reciter.name}
            verses={daily.ayat.verses}
            track={trackFrom(`daily:${daily.day}`, `آية اليوم · ${dailyLabel}`, daily.reciter.name, daily.ayat)}
            writeHref={`/khawater/new?ayah=${rangeKey(daily.range)}`}
          />
        )}
        <SwipeDeck initial={initial} initialSort={sort} />
      </div>
    </main>
  );
}
