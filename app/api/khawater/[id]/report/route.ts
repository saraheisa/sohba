import { z } from "zod";
import { reportKhatera } from "@/modules/khawater/application/use-cases/engage";
import { parseReason } from "@/modules/khawater/domain/report";
import { openRoute } from "@/modules/khawater/interface/guards";
import { handle, json, parseBody, shortIdSchema } from "@/modules/khawater/interface/http";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Context) {
  const route = openRoute(request);
  if (route instanceof Response) return route;
  return handle(async () => {
    const { reason } = await parseBody(request, z.object({ reason: z.string().max(40) }), 512);
    await reportKhatera(route.deps, shortIdSchema.parse((await params).id), parseReason(reason), route.ip, route.device);
    return json({ ok: true });
  });
}
