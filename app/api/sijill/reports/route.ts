import { z } from "zod";
import { getModerationQueue, moderate } from "@/modules/khawater/application/use-cases/moderation";
import { MODERATION_ACTIONS } from "@/modules/khawater/domain/report";
import { sijillRoute } from "@/modules/khawater/interface/admin";
import { handle, json, parseBody } from "@/modules/khawater/interface/http";

/** «البلاغات»: reported khawater and first khawater waiting for review. */
export async function GET(request: Request) {
  const deps = await sijillRoute(request);
  if (deps instanceof Response) return deps;
  return handle(async () => json({ ok: true, ...(await getModerationQueue(deps)) }));
}

const actionBody = z.object({
  id: z.string().uuid(),
  action: z.enum(MODERATION_ACTIONS as [string, ...string[]]).transform((value) => value as (typeof MODERATION_ACTIONS)[number]),
});

export async function POST(request: Request) {
  const deps = await sijillRoute(request);
  if (deps instanceof Response) return deps;
  return handle(async () => {
    const { id, action } = await parseBody(request, actionBody, 512);
    await moderate(deps, id, action);
    return json({ ok: true, ...(await getModerationQueue(deps)) });
  });
}
