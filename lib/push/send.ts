import { createHash } from "node:crypto";
import { sendNotification } from "web-push";
import { vapidConfig } from "@/lib/push/config";
import { pushStore } from "@/lib/push/store";
import type { DeviceRecord, PushMessage, SendReport, SendStatus } from "@/lib/push/types";

interface SendResult {
  status: SendStatus;
  detail?: string;
}

export class PushNotConfiguredError extends Error {
  constructor() {
    super("Push is not configured (missing VAPID keys)");
  }
}

/** Push services accept a topic of at most 32 URL-safe characters. */
export function topicFor(tag: string): string {
  return createHash("sha256").update(tag).digest("base64url").slice(0, 32);
}

function describe(endpoint: string, status: number, body: string): string {
  const host = new URL(endpoint).hostname;
  const reason = body.replace(/\s+/g, " ").trim().slice(0, 120);
  return `${host} → ${status}${reason ? ` ${reason}` : ""}`;
}

function classify(endpoint: string, statusCode: number, body: string): SendResult {
  // Unsubscribed, expired or uninstalled: the endpoint will never work again.
  if (statusCode === 404 || statusCode === 410) return { status: "gone", detail: describe(endpoint, statusCode, body) };
  if (statusCode === 403) {
    // Apple: our own VAPID JWT is wrong (bad subject, clock skew). Not the device's fault.
    if (/BadJwtToken|ExpiredJwtToken|BadSubject/i.test(body)) {
      return { status: "error", detail: describe(endpoint, statusCode, body) };
    }
    // Subscribed with a different VAPID key: it can never receive from us again.
    if (/VapidPkHashMismatch|does not correspond|credentials/i.test(body)) {
      return { status: "gone", detail: describe(endpoint, statusCode, body) };
    }
  }
  if (statusCode === 400 || statusCode === 413) {
    return { status: "rejected", detail: describe(endpoint, statusCode, body) };
  }
  return { status: "error", detail: describe(endpoint, statusCode, body) };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function sendToDevice(device: DeviceRecord, message: PushMessage): Promise<SendResult> {
  const vapid = vapidConfig();
  if (!vapid) throw new PushNotConfiguredError();

  const options = {
    vapidDetails: vapid,
    TTL: Math.max(0, Math.round(message.ttl)),
    urgency: message.urgency,
    topic: message.topic,
    timeout: 10_000,
  };

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await sendNotification({ endpoint: device.endpoint, keys: device.keys }, JSON.stringify(message.payload), options);
      return { status: "ok" };
    } catch (error) {
      const statusCode =
        typeof error === "object" && error && "statusCode" in error ? Number(error.statusCode) : 0;
      const body = typeof error === "object" && error && "body" in error ? String(error.body ?? "") : "";
      const transient = statusCode === 0 || statusCode === 429 || statusCode >= 500;
      if (transient && attempt === 0) {
        await wait(800);
        continue;
      }
      if (statusCode === 0) {
        const reason = error instanceof Error ? error.message : String(error);
        return { status: "error", detail: `${new URL(device.endpoint).hostname} → ${reason.slice(0, 120)}` };
      }
      return classify(device.endpoint, statusCode, body);
    }
  }
  return { status: "error", detail: "unreachable" };
}

/** Sends to each device (a few at a time) and forgets devices whose subscription is dead. */
export async function sendToDevices(devices: DeviceRecord[], message: PushMessage): Promise<SendReport> {
  const report: SendReport = { sent: 0, failed: 0, removed: 0, errors: [] };
  const gone: string[] = [];
  const queue = [...devices];

  const worker = async () => {
    for (let device = queue.shift(); device; device = queue.shift()) {
      const result = await sendToDevice(device, message);
      if (result.status === "ok") report.sent += 1;
      else if (result.status === "gone") {
        gone.push(device.id);
        console.info(`[push] dropping dead subscription ${device.label}: ${result.detail ?? "gone"}`);
      }
      else {
        report.failed += 1;
        if (result.detail && !report.errors.includes(result.detail) && report.errors.length < 5) {
          report.errors.push(result.detail);
        }
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(8, devices.length) }, worker));
  if (gone.length > 0) {
    await pushStore().removeDevices(gone);
    report.removed = gone.length;
  }
  return report;
}
