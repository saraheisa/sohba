import { z } from "zod";
import { addLoves } from "@/modules/khawater/application/use-cases/engage";
import { openRoute } from "@/modules/khawater/interface/guards";
import { handle, json, parseBody, shortIdSchema } from "@/modules/khawater/interface/http";

type Context = { params: Promise<{ id: string }> };

/** «وصلتني»: the client sends taps in batches. */
export async function POST(request: Request, { params }: Context) {
  const route = openRoute(request);
  if (route instanceof Response) return route;
  return handle(async () => {
    const { count } = await parseBody(request, z.object({ count: z.number().int().min(1).max(500) }), 256);
    const total = await addLoves(route.deps, shortIdSchema.parse((await params).id), count);
    return json({ ok: true, total });
  });
}
