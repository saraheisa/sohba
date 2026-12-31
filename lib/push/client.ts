/** Browser-only helpers for the push lifecycle. Server code lives in the sibling files. */
import { pendingMoveToken, settleMove } from "@/lib/site-move";

export type PushEnvironment =
  | "supported"
  | "ios-needs-install" // iPhone/iPad Safari tab: push only works from the Home Screen app
  | "in-app-browser" // WhatsApp, Instagram, Facebook… webviews have no push at all
  | "insecure" // plain http on a non-localhost host
  | "unsupported";

export class PushFlowError extends Error {
  constructor(
    readonly code:
      | "denied"
      | "dismissed"
      | "server-off"
      | "push-service"
      | "network"
      | "worker"
      | "not-registered"
      | "rate-limited"
      | "moved"
      | "unknown",
    message?: string,
  ) {
    super(message ?? code);
  }
}

export function isIos(): boolean {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

export function detectEnvironment(): PushEnvironment {
  if (typeof window === "undefined") return "unsupported";
  if (/FBAN|FBAV|Instagram|WhatsApp|Snapchat|TikTok|Line\/|; wv\)/i.test(navigator.userAgent)) {
    return "in-app-browser";
  }
  if (!window.isSecureContext) return "insecure";
  const capable = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  if (capable) return "supported";
  if (isIos() && !isStandalone()) return "ios-needs-install";
  return "unsupported";
}

export function isMac(): boolean {
  return /Macintosh|Mac OS X/.test(navigator.userAgent) && !isIos();
}

export function browserName(): "safari" | "chrome" | "firefox" | "edge" | "other" {
  const ua = navigator.userAgent;
  if (/Edg\//.test(ua)) return "edge";
  if (/Firefox\//.test(ua)) return "firefox";
  if (/Chrome\//.test(ua)) return "chrome";
  if (/Safari\//.test(ua)) return "safari";
  return "other";
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const padded = (value + "=".repeat((4 - (value.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

function sameBytes(a: ArrayBuffer | null | undefined, b: Uint8Array): boolean {
  if (!a) return false;
  const left = new Uint8Array(a);
  return left.length === b.length && left.every((byte, index) => byte === b[index]);
}

export async function registerWorker(): Promise<ServiceWorkerRegistration> {
  try {
    await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new PushFlowError("worker")), 15_000),
    );
    return await Promise.race([navigator.serviceWorker.ready, timeout]);
  } catch (error) {
    throw error instanceof PushFlowError ? error : new PushFlowError("worker", String(error));
  }
}

export async function fetchPublicKey(): Promise<Uint8Array<ArrayBuffer>> {
  let response: Response;
  try {
    response = await fetch("/api/push/key", { cache: "no-store" });
  } catch {
    throw new PushFlowError("network");
  }
  if (response.status === 503 || response.status === 404) throw new PushFlowError("server-off");
  if (!response.ok) throw new PushFlowError("unknown", `key ${response.status}`);
  const { publicKey } = (await response.json()) as { publicKey: string };
  return base64UrlToBytes(publicKey);
}

/** A subscription made with an older VAPID key can never receive from this server. */
export function subscriptionMatchesKey(subscription: PushSubscription, key: Uint8Array): boolean {
  return sameBytes(subscription.options?.applicationServerKey, key);
}

function classifySubscribeError(error: unknown): PushFlowError {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") {
    const permission = Notification.permission;
    // Already allowed but still refused: the browser's push service said no, not the user.
    if (permission === "granted") return new PushFlowError("push-service", String(error));
    return new PushFlowError(permission === "denied" ? "denied" : "dismissed");
  }
  if (name === "AbortError" || name === "InvalidStateError" || /push service/i.test(String(error))) {
    return new PushFlowError("push-service", String(error));
  }
  return new PushFlowError("unknown", String(error));
}

/**
 * Must be called straight from a click: subscribe() is what shows the permission
 * prompt, and Safari only allows that during a user gesture. That is why the worker
 * registration and the public key are prepared in advance.
 */
export async function subscribe(
  registration: ServiceWorkerRegistration,
  key: Uint8Array<ArrayBuffer>,
): Promise<{ subscription: PushSubscription; previousEndpoint: string | null }> {
  const options = { userVisibleOnly: true, applicationServerKey: key };
  try {
    // First await after the click. With the same key this also returns an existing subscription.
    return { subscription: await registration.pushManager.subscribe(options), previousEndpoint: null };
  } catch (error) {
    const existing = await registration.pushManager.getSubscription().catch(() => null);
    if (!existing || subscriptionMatchesKey(existing, key)) throw classifySubscribeError(error);
    // Subscribed with an old server key (InvalidStateError): replace it.
    await existing.unsubscribe().catch(() => undefined);
    try {
      return { subscription: await registration.pushManager.subscribe(options), previousEndpoint: existing.endpoint };
    } catch (retryError) {
      throw classifySubscribeError(retryError);
    }
  }
}

async function call<T>(url: string, method: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new PushFlowError("network");
  }
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (response.status === 503) throw new PushFlowError("server-off");
  if (response.status === 429) throw new PushFlowError("rate-limited");
  if (response.status === 409 && data.error === "moved") throw new PushFlowError("moved");
  if (response.status === 404 && data.error === "device-not-registered") throw new PushFlowError("not-registered");
  if (!response.ok) throw new PushFlowError("unknown", data.error ?? `HTTP ${response.status}`);
  return data;
}

export interface SyncResult {
  majlis: string[];
  khawater: boolean;
  created: boolean;
  /** "moved": the reminders came over from the old address, and the old device is gone. */
  welcome: "sent" | "moved" | "failed" | "gone" | "skipped";
}

export function syncDevice(
  subscription: PushSubscription,
  options: { majlis?: string[]; khawater?: boolean; previousEndpoint?: string | null; welcome?: boolean } = {},
): Promise<SyncResult> {
  return call<SyncResult>("/api/push/device", "POST", {
    subscription: subscription.toJSON(),
    majlis: options.majlis,
    khawater: options.khawater,
    previousEndpoint: options.previousEndpoint ?? null,
    welcome: options.welcome ?? false,
    moveToken: pendingMoveToken(),
  }).then(
    (result) => {
      settleMove(result.welcome);
      return result;
    },
    async (error: unknown) => {
      // Already switched to the new address: this leftover would bring every reminder twice.
      if (error instanceof PushFlowError && error.code === "moved") await subscription.unsubscribe().catch(() => undefined);
      throw error;
    },
  );
}

export async function forgetDevice(subscription: PushSubscription): Promise<void> {
  // Tell the server first, but unsubscribe locally even if that fails: a dead endpoint
  // is cleaned up automatically the next time something is sent to it.
  await call("/api/push/device", "DELETE", { endpoint: subscription.endpoint }).catch(() => undefined);
  await subscription.unsubscribe().catch(() => undefined);
}

export function selfTest(subscription: PushSubscription): Promise<{ ok: boolean; errors: string[] }> {
  return call("/api/push/device/test", "POST", { endpoint: subscription.endpoint });
}

export function errorText(error: unknown): string {
  const code = error instanceof PushFlowError ? error.code : "unknown";
  switch (code) {
    case "denied":
      return "الإشعارات مقفولة للموقع ده من المتصفح.";
    case "dismissed":
      return "الطلب اتقفل من غير اختيار. جرّبي تاني واختاري «سماح».";
    case "server-off":
      return "التذكير مش متاح دلوقتي من ناحيتنا. جرّبي بعدين.";
    case "push-service":
      return "خدمة الإشعارات في المتصفح مش شغالة. لو بتستخدمي Brave فعّلي «Google services for push messaging» من الإعدادات، أو جرّبي متصفح تاني.";
    case "network":
      return "مفيش اتصال بالإنترنت. اتأكدي من النت وجرّبي تاني.";
    case "worker":
      return "المتصفح ما قدرش يجهّز التذكير. حدّثي الصفحة وجرّبي تاني.";
    case "rate-limited":
      return "استني دقايق قبل التجربة الجاية 🙏";
    case "moved":
      return "التذكير اتنقل لعنوان صُحبة الجديد.";
    case "not-registered":
      return "الجهاز ده مش متسجل عندنا. اقفلي التذكير وفعّليه تاني.";
    default:
      return "حصل خطأ غير متوقع. حدّثي الصفحة وجرّبي تاني.";
  }
}
