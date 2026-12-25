import { cookies } from "next/headers";
import { pushConfigured } from "@/lib/push/config";
import { sendToOwnDevice } from "@/lib/push/dispatch";
import { DEVICE_COOKIE, deviceCookieOptions, forgetDevice, readDeviceId, syncDevice } from "@/lib/push/devices";
import { welcomeMessage } from "@/lib/push/messages";
import { deviceLabel, isPushEndpoint, parseBrowserSubscription, parseKhawaterChoice, parseMajlisChoice } from "@/lib/push/validate";
import { clientIp, fail, isSameOrigin, json, rateLimit, readJson } from "@/lib/http";

/**
 * Registers (or refreshes) this browser's subscription. The page calls it on every
 * visit while notifications are on, which heals lost or rotated subscriptions.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail(403, "cross-origin");
  if (!pushConfigured()) return fail(503, "push-not-configured");
  const wait = rateLimit(`device:${clientIp(request)}`, 30, 60_000);
  if (wait) return fail(429, "slow-down", { retryAfter: wait });

  const body = await readJson(request);
  const subscription = parseBrowserSubscription(body?.subscription);
  if (!body || !subscription) return fail(400, "invalid-subscription");

  const jar = await cookies();
  const previous = isPushEndpoint(body.previousEndpoint) ? body.previousEndpoint : null;
  const { device, created } = await syncDevice({
    subscription,
    majlis: parseMajlisChoice(body.majlis),
    khawater: parseKhawaterChoice(body.khawater),
    previousEndpoint: previous,
    cookieId: readDeviceId(jar.get(DEVICE_COOKIE)?.value),
    label: deviceLabel(request.headers.get("user-agent")),
  });
  jar.set(DEVICE_COOKIE, device.id, deviceCookieOptions);

  // A brand-new device gets one welcome push, to this device only: instant proof it works.
  // "gone" means the push service rejected this fresh subscription as dead (404/410) and
  // the record was dropped, so the browser must not show "on"; it re-subscribes instead.
  let welcome: "sent" | "failed" | "gone" | "skipped" = "skipped";
  if (created && body.welcome === true) {
    const log = await sendToOwnDevice(device, welcomeMessage(), "ترحيب بجهاز جديد").catch(() => null);
    welcome = !log ? "failed" : log.sent === 1 ? "sent" : log.removed === 1 ? "gone" : "failed";
  }

  return json({ ok: true, majlis: device.majlis, khawater: device.khawater !== false, created, welcome });
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return fail(403, "cross-origin");
  const body = await readJson(request);
  const endpoint = body?.endpoint;
  if (!isPushEndpoint(endpoint)) return fail(400, "invalid-endpoint");

  const jar = await cookies();
  await forgetDevice(endpoint, readDeviceId(jar.get(DEVICE_COOKIE)?.value));
  jar.delete(DEVICE_COOKIE);
  return json({ ok: true });
}
