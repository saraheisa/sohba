import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { vapidConfig } from "@/lib/push/config";
import { welcomeMessage } from "@/lib/push/messages";
import { pushStore } from "@/lib/push/store";
import type { DeviceRecord, PushMessage } from "@/lib/push/types";

/**
 * Moving one member's reminders from the old address to the new one. The old device gets
 * a token; the new address hands it back with its own subscription; and only after the
 * push service has accepted a message for the new one is the old one removed. If anything
 * fails before that, the old one keeps getting reminders.
 */
const TOKEN_HOURS = 24;

function sign(value: string): string {
  // Both addresses are the same server, so they share this key. No extra setting needed.
  const key = createHmac("sha256", vapidConfig()?.privateKey ?? "").update("sohba-move-v1").digest();
  return createHmac("sha256", key).update(value).digest("base64url");
}

/** Good for one thing: removing this device. Useless once it is gone, since ids are never reused. */
export function issueMoveToken(device: DeviceRecord): string {
  const body = `${device.id}.${Date.now() + TOKEN_HOURS * 60 * 60 * 1000}`;
  return `${body}.${sign(body)}`;
}

/** The old device a token stands for, or null when it is forged, expired, used, or not another device. */
export async function deviceToMove(token: unknown, replacement: DeviceRecord): Promise<DeviceRecord | null> {
  if (typeof token !== "string" || token.length > 200 || !vapidConfig()) return null;
  const [id = "", expires = "", signature = ""] = token.split(".");
  const expected = Buffer.from(sign(`${id}.${expires}`));
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  if (!(Number(expires) > Date.now()) || id === replacement.id) return null;
  return pushStore().getDevice(id);
}

/** The first push on the new address. The old address's subscription is removed once it is accepted. */
export function movedMessage(): PushMessage {
  const welcome = welcomeMessage();
  return {
    ...welcome,
    payload: {
      ...welcome.payload,
      title: "التذكير اتنقل معاكِ 🤍",
      body: "من النهارده تذكيرات المجالس هتوصلك من عنوان صُحبة الجديد 🌿",
    },
  };
}

/** This subscription was switched to the new address; it must not come back here by itself. */
export class DeviceMovedError extends Error {}

function movedKey(kind: "endpoint" | "device", value: string): string {
  return `moved:${kind}:${createHash("sha256").update(value).digest("base64url").slice(0, 32)}`;
}

/** Remembers the old device as moved first, so its browser can't register it again, then removes it. */
export async function retireMovedDevice(device: DeviceRecord): Promise<void> {
  const store = pushStore();
  const at = new Date().toISOString();
  await store.setMeta(movedKey("endpoint", device.endpoint), at);
  await store.setMeta(movedKey("device", device.id), at);
  await store.removeDevices([device.id]);
}

/**
 * The old address's browser still holds its subscription after the move and would sign up
 * again on its next visit, which means every reminder twice. Ask only about a subscription
 * that has no record.
 */
export async function hasMovedAway(endpoints: (string | null)[], deviceId: string | null = null): Promise<boolean> {
  const keys = endpoints.filter((item) => item !== null).map((endpoint) => movedKey("endpoint", endpoint));
  if (deviceId) keys.push(movedKey("device", deviceId));
  const found = await Promise.all(keys.map((key) => pushStore().getMeta(key)));
  return found.some(Boolean);
}
