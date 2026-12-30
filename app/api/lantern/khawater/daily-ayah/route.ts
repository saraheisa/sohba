import { z } from "zod";
import { fail } from "@/lib/http";
import {
  listDailyAyat,
  previewAyat,
  removeDailyAyah,
  setDailyAyah,
} from "@/modules/khawater/application/use-cases/daily-ayah";
import { parseRangeKey } from "@/modules/khawater/domain/ayah-range";
import { adminRoute } from "@/modules/khawater/interface/admin";
import { handle, json, parseBody, rangeSchema } from "@/modules/khawater/interface/http";

/** «آية اليوم»: the planned days, or ?preview=94:5-6 to hear a range before saving. */
export async function GET(request: Request) {
  const deps = await adminRoute(request);
  if (deps instanceof Response) return deps;
  return handle(async () => {
    const preview = new URL(request.url).searchParams.get("preview");
    if (preview) {
      const range = parseRangeKey(preview);
      if (!range) return fail(400, "invalid-range");
      return json({ ok: true, ayat: await previewAyat(deps, range) });
    }
    return json({ ok: true, ...(await listDailyAyat(deps)) });
  });
}

const saveBody = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  range: rangeSchema,
  notify: z.boolean().default(false),
});

export async function POST(request: Request) {
  const deps = await adminRoute(request);
  if (deps instanceof Response) return deps;
  return handle(async () => {
    const saved = await setDailyAyah(deps, await parseBody(request, saveBody));
    return json({ ok: true, saved: { ...saved, updatedAt: saved.updatedAt.toISOString() } });
  });
}

export async function DELETE(request: Request) {
  const deps = await adminRoute(request);
  if (deps instanceof Response) return deps;
  return handle(async () => {
    const { day } = await parseBody(request, z.object({ day: z.string() }), 256);
    await removeDailyAyah(deps, day);
    return json({ ok: true });
  });
}
