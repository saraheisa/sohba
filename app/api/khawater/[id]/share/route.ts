import { z } from "zod";
import { recordShare } from "@/modules/khawater/application/use-cases/engage";
import { openRoute } from "@/modules/khawater/interface/guards";
import { handle, json, parseBody, shortIdSchema } from "@/modules/khawater/interface/http";

type Context = { params: Promise<{ id: string }> };

/** Counts shares by channel; nothing is shown to members. */
export async function POST(request: Request, { params }: Context) {
  const route = openRoute(request);
  if (route instanceof Response) return route;
  return handle(async () => {
    const { channel } = await parseBody(request, z.object({ channel: z.string().max(20) }), 256);
    await recordShare(route.deps, shortIdSchema.parse((await params).id), channel);
    return json({ ok: true });
  });
}
