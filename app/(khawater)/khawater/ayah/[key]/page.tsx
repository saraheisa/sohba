import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSettings } from "@/modules/khawater/application/use-cases/daily-ayah";
import { getKhawaterOnAyah } from "@/modules/khawater/application/use-cases/read-khawater";
import { loadAyat } from "@/modules/khawater/application/views";
import { parseRangeKey, rangeKey, rangeLabel } from "@/modules/khawater/domain/ayah-range";
import { reciterOrDefault } from "@/modules/khawater/domain/reciters";
import { isKhawaterEnabled, khawaterDeps } from "@/modules/khawater/container";
import { ListenButton } from "@/modules/khawater/ui/audio/ListenButton";
import { trackFrom } from "@/modules/khawater/ui/audio/tracks";
import { AyahText } from "@/modules/khawater/ui/ayah/AyahText";
import { khawaterCount } from "@/modules/khawater/ui/format";
import { PlusIcon } from "@/modules/khawater/ui/icons";
import { KhawaterOff } from "@/modules/khawater/ui/layout/KhawaterOff";
import { TopBar } from "@/modules/khawater/ui/layout/TopBar";
import pages from "@/modules/khawater/ui/layout/pages.module.css";
import { LoveButton } from "@/modules/khawater/ui/love/LoveButton";
import styles from "@/modules/khawater/ui/detail/OnAyah.module.css";

type Props = { params: Promise<{ key: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const range = parseRangeKey(decodeURIComponent((await params).key));
  return { title: range ? `خواطر على ${rangeLabel(range)} | صُحبة` : "خواطر | صُحبة" };
}

/** Every khatera on one ayah (or range), most «وصلتني» first. */
export default async function OnAyahPage({ params }: Props) {
  if (!isKhawaterEnabled()) return <KhawaterOff />;
  const range = parseRangeKey(decodeURIComponent((await params).key));
  if (!range) notFound();

  const deps = khawaterDeps();
  const reciter = reciterOrDefault((await getSettings(deps)).reciterId);
  const [result, ayat] = await Promise.all([getKhawaterOnAyah(deps, range), loadAyat(deps.quran, [range], reciter)]);
  const label = rangeLabel(range);
  const track = trackFrom(`ayah:${rangeKey(range)}`, label, reciter.name, ayat);

  return (
    <main className={pages.page} data-page-shell>
      <div className={pages.column}>
        <TopBar back={{ href: "/khawater", label: "رجوع" }} title={label} />
        <section className={`${styles.ayahCard} ${pages.rise}`}>
          {ayat.verses.length > 0 ? <AyahText verses={ayat.verses} className={styles.ayah} /> : null}
          {track && (
            <div className={styles.listenRow}>
              <ListenButton track={track} className={styles.listen} />
            </div>
          )}
        </section>
        <h1 className={styles.count}>{khawaterCount(result.total)}</h1>
        <ol className={styles.list}>
          {result.items.map((item, index) => (
            <li key={item.id} className={styles.row} style={{ animationDelay: `${Math.min(index, 6) * 90}ms` }}>
              <Link href={`/k/${item.shortId}`} className={styles.text} transitionTypes={["nav-forward"]}>
                {item.body}
              </Link>
              <div className={styles.meta}>
                <span className={styles.avatar} aria-hidden="true">
                  {item.initial}
                </span>
                <span className={styles.name}>{item.name}</span>
                <LoveButton shortId={item.shortId} count={item.loveCount} mine={item.myLoves} />
              </div>
            </li>
          ))}
        </ol>
        <Link className={`${pages.primary} ${styles.write}`} href={`/khawater/new?ayah=${rangeKey(range)}`} transitionTypes={["nav-forward"]}>
          <PlusIcon size={18} />
          اكتبي خاطرتك على الآية دي
        </Link>
      </div>
    </main>
  );
}
