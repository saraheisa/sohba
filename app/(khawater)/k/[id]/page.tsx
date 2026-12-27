import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { isAdmin } from "@/lib/admin/session";
import { sijill } from "@/lib/admin/sijill";
import { getKhatera, getKhawaterOnAyah, getNeighbors } from "@/modules/khawater/application/use-cases/read-khawater";
import { rangeKey } from "@/modules/khawater/domain/ayah-range";
import { getSettings } from "@/modules/khawater/application/use-cases/daily-ayah";
import { reciterOrDefault } from "@/modules/khawater/domain/reciters";
import { PROVIDER_CREDIT } from "@/modules/khawater/domain/verse";
import { isKhawaterEnabled, khawaterDeps } from "@/modules/khawater/container";
import { ListenButton } from "@/modules/khawater/ui/audio/ListenButton";
import { trackFrom } from "@/modules/khawater/ui/audio/tracks";
import { AyahText, ayatLength } from "@/modules/khawater/ui/ayah/AyahText";
import { DetailMenu, FloatingBar, LoveShareCard } from "@/modules/khawater/ui/detail/DetailClient";
import styles from "@/modules/khawater/ui/detail/Detail.module.css";
import { LONG_AYAH_CHARS, toneFor, whenText } from "@/modules/khawater/ui/format";
import { BackIcon, NextIcon, Rosette } from "@/modules/khawater/ui/icons";
import { KhawaterOff } from "@/modules/khawater/ui/layout/KhawaterOff";
import { TopBar } from "@/modules/khawater/ui/layout/TopBar";
import pages from "@/modules/khawater/ui/layout/pages.module.css";

type Props = { params: Promise<{ id: string }> };

const load = cache(async (id: string) =>
  // Report links in «السجل» (and the lantern) open hidden and waiting khawater too.
  isKhawaterEnabled()
    ? getKhatera(khawaterDeps(), id, { asAdmin: (await sijill.isUnlocked()) || (await isAdmin()) })
    : null,
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const khatera = await load((await params).id);
  if (!khatera) return { title: "خواطر | صُحبة" };
  const title = `خاطرة ${khatera.name} على ${khatera.label}`;
  const description = khatera.body.slice(0, 160);
  return {
    title: `${title} | صُحبة`,
    description,
    alternates: { canonical: `/k/${khatera.shortId}` },
    robots: khatera.status === "published" ? undefined : { index: false },
    openGraph: { type: "article", title, description, url: `/k/${khatera.shortId}`, images: [{ url: "/og.jpg", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: ["/og.jpg"] },
  };
}

export default async function KhateraPage({ params }: Props) {
  if (!isKhawaterEnabled()) return <KhawaterOff />;
  const khatera = await load((await params).id);
  if (!khatera) notFound();

  const [settings, neighbors, onAyah] = await Promise.all([
    getSettings(khawaterDeps()),
    getNeighbors(khawaterDeps(), khatera),
    getKhawaterOnAyah(khawaterDeps(), khatera.ranges[0]!).catch(() => null),
  ]);
  // Wide screens list a few other khawater on the same ayah beside this one.
  const others = (onAyah?.items ?? []).filter((item) => item.id !== khatera.id).slice(0, 3);
  const reciter = reciterOrDefault(settings.reciterId);
  const verses = khatera.ayat.verses;
  const long = ayatLength(verses) > LONG_AYAH_CHARS;
  const track = trackFrom(`khatera:${khatera.shortId}`, khatera.label, reciter.name, khatera.ayat);
  const shareable = {
    shortId: khatera.shortId,
    name: khatera.name,
    label: khatera.label,
    ayahPreview: verses.map((verse) => verse.text).join(" "),
    body: khatera.body,
  };
  const firstRange = khatera.ranges[0]!;
  const credit = khatera.ayat.provider ? `${PROVIDER_CREDIT[khatera.ayat.provider]} · ${reciter.name}` : null;

  const author = (
    <div className={styles.author}>
      <span className={styles.avatar} aria-hidden="true">
        {khatera.initial}
      </span>
      <span className={styles.who}>
        <span className={styles.name}>{khatera.name}</span>
        <time className={styles.time} dateTime={khatera.createdAt}>
          {whenText(khatera.createdAt)}
        </time>
      </span>
    </div>
  );

  const waiting = khatera.status !== "published" && (
    <p className={styles.notice} role="status">
      {khatera.status === "pending"
        ? khatera.isOwner
          ? "مستنية المراجعة، وهتظهر للكل بعدها"
          : "في انتظار المراجعة، ولا تظهر للصُحبة"
        : khatera.isOwner
          ? "الخاطرة دي مخفية دلوقتي"
          : "مخفية عن الصُحبة حاليًا"}
    </p>
  );

  return (
    <main className={pages.page} data-page-shell>
      <div className={pages.column} data-wide>
        <TopBar
          back={{ href: "/khawater", label: "رجوع" }}
          title={long ? khatera.label : "خاطرة"}
          end={<DetailMenu shortId={khatera.shortId} isOwner={khatera.isOwner} />}
        />
        {waiting}

        <div className={styles.layout}>
        {long ? (
          <div className={styles.ayahSide}>
            <div className={styles.progress} aria-hidden="true">
              <span />
            </div>
            <article className={`${styles.mushaf} ${pages.rise}`}>
              <div className={styles.frameOuter}>
                <div className={styles.frameInner}>
                  <AyahText verses={verses} className={styles.mushafText} />
                </div>
              </div>
            </article>
            {track && (
              <ListenButton
                track={track}
                className={styles.listenLight}
                label={{ play: "استمعي للآية", pause: "إيقاف" }}
              />
            )}
          </div>
        ) : (
          <div className={styles.ayahSide}>
            <section
              className={`${styles.ayahPanel} ${pages.rise}`}
              style={{ background: toneFor(khatera.id) }}
            >
              <Rosette size={200} className={styles.rosette} />
              <Link className={styles.ref} href={`/khawater/ayah/${rangeKey(firstRange)}`} transitionTypes={["nav-forward"]}>
                {khatera.label} ←
              </Link>
              {verses.length > 0 ? (
                <AyahText verses={verses} className={styles.ayah} />
              ) : (
                <p className={styles.missing}>الآيات مش راضية تحمّل دلوقتي</p>
              )}
              {track && (
                <div className={styles.listenRow}>
                  <ListenButton track={track} className={styles.listen} label={{ play: "استمعي للآية", pause: "إيقاف" }} />
                  <span className={styles.reciter}>{reciter.name}</span>
                  <Link className={styles.allOnAyah} href={`/khawater/ayah/${rangeKey(firstRange)}`} transitionTypes={["nav-forward"]}>
                    كل الخواطر على الآية
                  </Link>
                </div>
              )}
            </section>
          </div>
        )}

        <div className={styles.textSide}>
        {author}
        <p className={styles.body}>{khatera.body}</p>
        <LoveShareCard item={shareable} count={khatera.loveCount} mine={khatera.myLoves} />
        {credit && <p className={styles.credit}>{credit}</p>}

        {others.length > 0 && (
          <section className={styles.others} aria-labelledby="others-title">
            <h2 id="others-title" className={styles.othersTitle}>
              خواطر تانية على الآية
            </h2>
            {others.map((item) => (
              <Link key={item.id} className={styles.otherRow} href={`/k/${item.shortId}`} transitionTypes={["nav-forward"]}>
                <span className={styles.otherAvatar} aria-hidden="true">
                  {item.initial}
                </span>
                <span className={styles.otherText}>
                  <b>{item.name}</b>
                  <span>{item.body}</span>
                </span>
              </Link>
            ))}
          </section>
        )}

        {(neighbors.newer || neighbors.older) && (
          <nav className={styles.steps} aria-label="خواطر أخرى">
            {neighbors.newer ? (
              <Link className={styles.stepLink} href={`/k/${neighbors.newer}`} transitionTypes={["nav-back"]} rel="prev">
                <BackIcon size={18} />
                السابقة
              </Link>
            ) : (
              <span />
            )}
            {neighbors.older ? (
              <Link className={styles.stepLink} href={`/k/${neighbors.older}`} transitionTypes={["nav-forward"]} rel="next">
                التالية
                <NextIcon size={18} />
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}

        <nav className={styles.cta} aria-label="خواطر صُحبة">
          <Link className={pages.gold} href="/khawater" transitionTypes={["nav-forward"]}>
            اقرئي خواطر الصُحبة ←
          </Link>
          <Link className={pages.secondary} href="/khawater/new" transitionTypes={["nav-forward"]}>
            اكتبي خاطرتك
          </Link>
        </nav>
        </div>
        </div>

        <FloatingBar item={shareable} count={khatera.loveCount} mine={khatera.myLoves} />
      </div>
    </main>
  );
}
