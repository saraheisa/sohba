import { randomUUID } from "node:crypto";
import { DeviceMovedError, hasMovedAway } from "@/lib/push/move";
import { pushStore } from "@/lib/push/store";
import type { BrowserSubscription, DeviceRecord } from "@/lib/push/types";
import { allMajlisSlugs } from "@/lib/push/validate";

/**
 * Ties this browser to its stored subscription. It is how the server knows which
 * device "this device" is, so a test can never be pointed at someone else's phone.
 */
export const DEVICE_COOKIE = "sohba_device";

export const deviceCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 400,
};

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function readDeviceId(value: string | undefined): string | null {
  return value && uuid.test(value) ? value : null;
}

interface SyncInput {
  subscription: BrowserSubscription;
  majlis: string[] | null;
  khawater: boolean | null;
  /** Endpoint the browser had before it re-subscribed (key rotation, pushsubscriptionchange). */
  previousEndpoint: string | null;
  cookieId: string | null;
  label: string;
  /** Host the browser is on. */
  site: string;
  /** She pressed the button just now, as opposed to the page checking in by itself. */
  asked: boolean;
}

/**
 * Idempotent: the browser calls this on every visit, so a subscription lost by the
 * server, or rotated by the browser, heals itself without a duplicate record.
 */
export async function syncDevice(input: SyncInput): Promise<{ device: DeviceRecord; created: boolean }> {
  const store = pushStore();
  const existing =
    (await store.findDeviceByEndpoint(input.subscription.endpoint)) ??
    (input.previousEndpoint ? await store.findDeviceByEndpoint(input.previousEndpoint) : null) ??
    (input.cookieId ? await store.getDevice(input.cookieId) : null);

  if (!existing && !input.asked) {
    const endpoints = [input.subscription.endpoint, input.previousEndpoint];
    if (await hasMovedAway(endpoints, input.cookieId)) throw new DeviceMovedError();
  }

  const now = new Date().toISOString();
  const device: DeviceRecord = {
    id: existing?.id ?? randomUUID(),
    endpoint: input.subscription.endpoint,
    keys: input.subscription.keys,
    majlis: input.majlis ?? existing?.majlis ?? allMajlisSlugs(),
    khawater: input.khawater ?? existing?.khawater ?? false,
    label: input.label,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    site: input.site,
  };

  const unchanged =
    existing &&
    existing.endpoint === device.endpoint &&
    existing.site === device.site &&
    existing.keys.auth === device.keys.auth &&
    existing.keys.p256dh === device.keys.p256dh &&
    existing.label === device.label &&
    existing.majlis.join() === device.majlis.join() &&
    existing.khawater === device.khawater;

  if (!unchanged) await store.putDevice(device);
  return { device: unchanged ? existing : device, created: !existing };
}

export async function forgetDevice(endpoint: string, cookieId: string | null): Promise<void> {
  const store = pushStore();
  const ids = new Set<string>();
  const byEndpoint = await store.findDeviceByEndpoint(endpoint);
  if (byEndpoint) ids.add(byEndpoint.id);
  if (cookieId && (await store.getDevice(cookieId))) ids.add(cookieId);
  await store.removeDevices([...ids]);
}

/**
 * The only way to get a single-device target: the stored record must carry the id in
 * this browser's own cookie AND the endpoint this browser reports right now.
 */
export async function resolveOwnDevice(cookieId: string | null, endpoint: string): Promise<DeviceRecord | null> {
  if (!cookieId) return null;
  const device = await pushStore().getDevice(cookieId);
  return device && device.endpoint === endpoint ? device : null;
}

/** Devices that want a push for each new khatera. */
export function wantsKhawater(device: DeviceRecord): boolean {
  return device.khawater === true;
}
