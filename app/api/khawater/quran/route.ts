import { z } from "zod";
import { fail } from "@/lib/http";
import { parseRangeKey } from "@/modules/khawater/domain/ayah-range";
import { DomainError } from "@/modules/khawater/domain/errors";
import { openRoute } from "@/modules/khawater/interface/guards";
import { handle, json } from "@/modules/khawater/interface/http";

const LIMIT = { limit: 120, windowSeconds: 60 };

/**
 * For the ayah picker: the text of a range (?range=2:1-50) or a word search (?q=يسرا).
 * Proxied through the server so Quran Foundation credentials never reach the browser.
 */
export async function GET(request: Request) {
  const route = openRoute(request);
  if (route instanceof Response) return route;
  return handle(async () => {
    const allowed = await route.deps.limiter.hit(`quran:${route.ip}`, LIMIT);
    if (!allowed.ok) throw new DomainError("rate-limited", { retryAfter: allowed.retryAfter });

    const params = new URL(request.url).searchParams;
    const rangeParam = params.get("range");
    if (rangeParam) {
      const range = parseRangeKey(rangeParam);
      if (!range || range.to - range.from >= 60) return fail(400, "invalid-range");
      const result = await route.deps.quran.getVerses(range);
      return json({ ok: true, ...result });
    }

    const query = z.string().trim().min(2).max(40).parse(params.get("q") ?? "");
    return json({ ok: true, verses: await route.deps.quran.search(query, 30) });
  });
}
