import { cookies } from "next/headers";
import { z } from "zod";
import { DEVICE_COOKIE, readDeviceId } from "@/lib/push/devices";
import { publishKhatera } from "@/modules/khawater/application/use-cases/publish-khatera";
import { getFeed } from "@/modules/khawater/application/use-cases/read-khawater";
import { openRoute } from "@/modules/khawater/interface/guards";
import { handle, json, parseBody, rangeSchema } from "@/modules/khawater/interface/http";

const feedQuery = z.object({
  sort: z.enum(["latest", "loved", "today"]).default("latest"),
  cursor: z.string().max(200).optional(),
});

/** One page of the swipe deck. */
export async function GET(request: Request) {
  const route = openRoute(request);
  if (route instanceof Response) return route;
  return handle(async () => {
    const params = new URL(request.url).searchParams;
    const query = feedQuery.parse({ sort: params.get("sort") ?? undefined, cursor: params.get("cursor") ?? undefined });
    return json({ ok: true, ...(await getFeed(route.deps, query)) });
  });
}

const publishBody = z.object({
  ranges: z.array(rangeSchema).min(1).max(40),
  body: z.string().max(4_000),
  displayName: z.string().max(60).nullable(),
  humanToken: z.string().max(2_048).nullish(),
});

export async function POST(request: Request) {
  const route = openRoute(request);
  if (route instanceof Response) return route;
  return handle(async () => {
    const input = await parseBody(request, publishBody);
    const pushDevice = readDeviceId((await cookies()).get(DEVICE_COOKIE)?.value);
    const khatera = await publishKhatera(route.deps, { ...input, ip: route.ip, device: route.device, pushDevice });
    return json({ ok: true, khatera }, 201);
  });
}
