import { cookies } from "next/headers";
import { siteMove } from "@/lib/site";
import { DEVICE_COOKIE, readDeviceId, resolveOwnDevice } from "@/lib/push/devices";
import { issueMoveToken } from "@/lib/push/move";
import { isPushEndpoint } from "@/lib/push/validate";
import { clientIp, fail, isSameOrigin, json, rateLimit, readJson } from "@/lib/http";

/** A subscriber on the old address pressed «انقلي التذكير»: the token her new address needs. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail(403, "cross-origin");
  if (!siteMove(request.headers.get("host"))) return fail(404, "not-moving");
  const wait = rateLimit(`move:${clientIp(request)}`, 20, 60_000);
  if (wait) return fail(429, "slow-down", { retryAfter: wait });

  const endpoint = (await readJson(request))?.endpoint;
  if (!isPushEndpoint(endpoint)) return fail(400, "invalid-endpoint");
  const device = await resolveOwnDevice(readDeviceId((await cookies()).get(DEVICE_COOKIE)?.value), endpoint);
  if (!device) return fail(404, "device-not-registered");

  return json({ ok: true, token: issueMoveToken(device), majlis: device.majlis });
}
