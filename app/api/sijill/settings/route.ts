import { z } from "zod";
import { getSettings, updateSettings } from "@/modules/khawater/application/use-cases/daily-ayah";
import { RECITERS } from "@/modules/khawater/domain/reciters";
import { sijillRoute } from "@/modules/khawater/interface/admin";
import { handle, json, parseBody } from "@/modules/khawater/interface/http";

const reciters = RECITERS.map(({ id, name }) => ({ id, name }));

/** «القارئ» and the «مراجعة أول خاطرة» switch. */
export async function GET(request: Request) {
  const deps = await sijillRoute(request);
  if (deps instanceof Response) return deps;
  return handle(async () => json({ ok: true, settings: await getSettings(deps), reciters }));
}

const patchBody = z.object({
  reciterId: z.string().max(40).optional(),
  reviewFirstPosts: z.boolean().optional(),
});

export async function PUT(request: Request) {
  const deps = await sijillRoute(request);
  if (deps instanceof Response) return deps;
  return handle(async () => {
    const settings = await updateSettings(deps, await parseBody(request, patchBody, 512));
    return json({ ok: true, settings, reciters });
  });
}
