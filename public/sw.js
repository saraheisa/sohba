/* Sohba service worker: shows majlis reminders. Payload shape: lib/push/types.ts PushPayload. */
const SW_VERSION = "2";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

function readPayload(event) {
  const fallback = { title: "صُحبة 🌿", body: "تذكير لطيف من صُحبة", url: "/", tag: "sohba", kind: "reminder" };
  if (!event.data) return fallback;
  try {
    return { ...fallback, ...event.data.json() };
  } catch {
    return { ...fallback, body: event.data.text() || fallback.body };
  }
}

async function tellPages(message) {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const client of windows) client.postMessage(message);
}

self.addEventListener("push", (event) => {
  const payload = readPayload(event);
  // Every push must show a notification: Safari cancels the subscription of a site
  // that receives pushes without showing one.
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(payload.title, {
        body: payload.body,
        icon: "/icon.png",
        badge: "/icon.png",
        tag: payload.tag,
        // Without this a second message with the same tag silently replaces the first
        // (no banner, no sound), which looked like "nothing arrived" on macOS.
        renotify: Boolean(payload.tag),
        lang: "ar",
        dir: "rtl",
        timestamp: payload.sentAt ? Date.parse(payload.sentAt) : Date.now(),
        data: { url: payload.url || "/", kind: payload.kind },
      }),
      // Lets an open page confirm "your browser received it", which separates a
      // server problem from an OS that is hiding notifications.
      tellPages({ type: "sohba:push-received", tag: payload.tag, kind: payload.kind, title: payload.title }),
    ]),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const existing = windows.find((client) => new URL(client.url).origin === self.location.origin);
      if (existing) {
        try {
          const focused = await existing.focus();
          if (focused.url !== target) await focused.navigate(target);
          return;
        } catch {
          // navigate() fails on pages this worker does not control yet; open a tab instead.
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});

function base64UrlToBytes(value) {
  const padded = (value + "=".repeat((4 - (value.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

// The browser rotated or expired the subscription: get a new one and tell the server,
// passing the old endpoint so the same device record is updated instead of duplicated.
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    (async () => {
      let subscription = event.newSubscription;
      if (!subscription) {
        const response = await fetch("/api/push/key");
        if (!response.ok) return;
        const { publicKey } = await response.json();
        subscription = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64UrlToBytes(publicKey),
        });
      }
      await fetch("/api/push/device", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: subscription.toJSON(),
          previousEndpoint: event.oldSubscription ? event.oldSubscription.endpoint : null,
        }),
      });
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "sohba:version") {
    event.source?.postMessage({ type: "sohba:version", version: SW_VERSION });
  }
});
