import { cookies } from "next/headers";
import { sendToOwnDevice } from "@/lib/push/dispatch";
import { DEVICE_COOKIE, readDeviceId, resolveOwnDevice } from "@/lib/push/devices";
import { pingMessage } from "@/lib/push/messages";
import { PushNotConfiguredError } from "@/lib/push/send";
import { isPushEndpoint } from "@/lib/push/validate";
import { fail, isSameOrigin, json, rateLimit, readJson } from "@/lib/http";

/** "Did it work?" for any visitor: one ping, to the device asking, and nowhere else. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail(403, "cross-origin");
  const body = await readJson(request);
  const endpoint = body?.endpoint;
  if (!isPushEndpoint(endpoint)) return fail(400, "invalid-endpoint");

  const device = await resolveOwnDevice(readDeviceId((await cookies()).get(DEVICE_COOKIE)?.value), endpoint);
  if (!device) return fail(404, "device-not-registered");

  const wait = rateLimit(`self-test:${device.id}`, 3, 10 * 60_000);
  if (wait) return fail(429, "slow-down", { retryAfter: wait });

  try {
    const log = await sendToOwnDevice(device, pingMessage(), "تجربة من الزائرة");
    return json({ ok: log.sent === 1, sent: log.sent, removed: log.removed, errors: log.errors });
  } catch (error) {
    if (error instanceof PushNotConfiguredError) return fail(503, "push-not-configured");
    throw error;
  }
}
