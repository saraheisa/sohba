import { z } from "zod";
import { deleteKhatera, editKhatera } from "@/modules/khawater/application/use-cases/own-khatera";
import { getKhatera } from "@/modules/khawater/application/use-cases/read-khawater";
import { openRoute } from "@/modules/khawater/interface/guards";
import { handle, json, parseBody, rangeSchema, shortIdSchema } from "@/modules/khawater/interface/http";
import { fail } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  const route = openRoute(request);
  if (route instanceof Response) return route;
  return handle(async () => {
    const khatera = await getKhatera(route.deps, shortIdSchema.parse((await params).id));
    return khatera ? json({ ok: true, khatera }) : fail(404, "not-found");
  });
}

const editBody = z.object({
  body: z.string().max(4_000).optional(),
  ranges: z.array(rangeSchema).min(1).max(40).optional(),
  displayName: z.string().max(60).nullable().optional(),
});

/** Only the device that wrote it may edit. */
export async function PATCH(request: Request, { params }: Context) {
  const route = openRoute(request);
  if (route instanceof Response) return route;
  return handle(async () => {
    const shortId = shortIdSchema.parse((await params).id);
    const khatera = await editKhatera(route.deps, { shortId, ...(await parseBody(request, editBody)) });
    return json({ ok: true, khatera });
  });
}

export async function DELETE(request: Request, { params }: Context) {
  const route = openRoute(request);
  if (route instanceof Response) return route;
  return handle(async () => {
    await deleteKhatera(route.deps, shortIdSchema.parse((await params).id));
    return json({ ok: true });
  });
}
