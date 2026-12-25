import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getDailyAyah } from "@/modules/khawater/application/use-cases/daily-ayah";
import { getKhatera } from "@/modules/khawater/application/use-cases/read-khawater";
import { parseRangeKey } from "@/modules/khawater/domain/ayah-range";
import { isKhawaterEnabled, khawaterConfig, khawaterDeps } from "@/modules/khawater/container";
import { ComposeFlow, type ComposeStart } from "@/modules/khawater/ui/compose/ComposeFlow";
import { KhawaterOff } from "@/modules/khawater/ui/layout/KhawaterOff";

export const metadata: Metadata = { title: "خاطرة جديدة | صُحبة", robots: { index: false } };

type Props = { searchParams: Promise<{ ayah?: string; today?: string; edit?: string }> };

export default async function NewKhateraPage({ searchParams }: Props) {
  // Always per request: the feature switch and the data depend on runtime settings.
  await connection();
  if (!isKhawaterEnabled()) return <KhawaterOff />;
  const query = await searchParams;
  const deps = khawaterDeps();
  const [daily, author] = await Promise.all([getDailyAyah(deps).catch(() => null), deps.identity.current()]);

  let start: ComposeStart = { mode: "new", ranges: [] };
  if (query.edit) {
    const khatera = await getKhatera(deps, query.edit);
    if (!khatera?.isOwner) redirect("/khawater");
    start = {
      mode: "edit",
      shortId: khatera.shortId,
      ranges: khatera.ranges,
      body: khatera.body,
      displayName: khatera.anonymous ? null : khatera.name,
    };
  } else if (query.ayah) {
    const range = parseRangeKey(query.ayah);
    if (range) start = { mode: "new", ranges: [range] };
  } else if (query.today && daily) {
    start = { mode: "new", ranges: [daily.range] };
  }

  // A device's first khatera passes a human check when Turnstile is set up.
  const firstPost = !author || (await deps.khawater.countByAuthor(author.id, ["published"])) === 0;
  const turnstile = khawaterConfig().turnstile;

  return (
    <ComposeFlow
      start={start}
      dailyRange={daily?.range ?? null}
      lastName={author?.displayName ?? null}
      turnstileSiteKey={turnstile && firstPost && start.mode === "new" ? turnstile.siteKey : null}
    />
  );
}
