/** Browser side of leaving an old address. components/SiteMove.tsx shows it. */
import { moveHash } from "@/lib/move-hash";
import { PushFlowError, forgetDevice, isStandalone, syncDevice } from "@/lib/push/client";
import { captureArrival, siteMoveStore } from "@/lib/site-move";

/** "unknown": the browser wouldn't say, so nothing is risked. */
type HeldSubscription = "some" | "none" | "unknown";

interface OldSiteVisit {
  held: HeldSubscription;
  /** Her reminders already run on the new address; this browser's leftover subscription is dead weight. */
  moved: boolean;
  /** Opened from the Home Screen icon, which can't be carried to another address. */
  standalone: boolean;
}

/**
 * go: straight to the same page on the new address. stay: here, with the invitation.
 * Only someone with nothing to lose is sent along by herself.
 */
function visitOldSite({ held, moved, standalone }: OldSiteVisit): "go" | "stay" | "leave-alone" {
  if (held === "unknown") return "leave-alone";
  if (standalone) return "stay";
  return held === "none" || moved ? "go" : "stay";
}

function giveUpAfter<T>(ms: number, work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), ms);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

async function currentSubscription(): Promise<PushSubscription | null> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return null;
  const registration = await navigator.serviceWorker.getRegistration("/");
  const subscription = (await registration?.pushManager.getSubscription()) ?? null;
  // Without permission it is dead: nothing reaches her through it.
  return Notification.permission === "granted" ? subscription : null;
}

async function post<T>(url: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new PushFlowError("network");
  }
  if (response.status === 429) throw new PushFlowError("rate-limited");
  if (!response.ok) throw new PushFlowError("unknown", `HTTP ${response.status}`);
  return (await response.json()) as T;
}

function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Her majlis choice on this address, in case the server lost its copy. */
function storedMajlis(): string[] | undefined {
  try {
    const value: unknown = JSON.parse(readStored("sohba-push-majlis") ?? "null");
    return Array.isArray(value) ? (value as string[]) : undefined;
  } catch {
    return undefined;
  }
}

/** The new address, on the page she is on now. */
function samePageOn(to: string): string {
  return to + window.location.pathname + window.location.search + window.location.hash;
}

/** Runs once per page load, on every address. */
export async function lookAround(home: string): Promise<void> {
  if (window.location.host === new URL(home).host) {
    siteMoveStore.set({ status: "home", arrived: captureArrival() !== null });
    return;
  }

  let held: HeldSubscription = "unknown";
  let subscription: PushSubscription | null = null;
  try {
    subscription = await giveUpAfter(8_000, currentSubscription());
    held = subscription ? "some" : "none";
  } catch {
    // Can't tell whether she has reminders here, so don't move her.
  }

  const { to, moved } = await giveUpAfter(
    15_000,
    post<{ to: string | null; moved: boolean }>("/api/move", { endpoint: subscription?.endpoint }),
  );
  const visit = to ? visitOldSite({ held, moved, standalone: isStandalone() }) : "leave-alone";
  if (!to || visit === "leave-alone") {
    siteMoveStore.set({ status: "home", arrived: false });
    return;
  }

  // Left over from before she switched. The new address has its own.
  if (moved) await subscription?.unsubscribe().catch(() => undefined);
  if (visit === "go") {
    siteMoveStore.set({ status: "leaving", arrived: false });
    window.location.replace(samePageOn(to));
    return;
  }
  siteMoveStore.set({ status: "staying", arrived: false, to, moved, subscribed: held === "some" && !moved });
}

/** Her choices, from the server where possible. Also makes sure it and this browser agree on which device this is. */
async function checkIn(subscription: PushSubscription): Promise<string[]> {
  return (await syncDevice(subscription, { majlis: storedMajlis() })).majlis;
}

export async function currentChoice(): Promise<string[] | null> {
  const subscription = await currentSubscription();
  return subscription ? checkIn(subscription) : null;
}

/** The link to follow for the new address. Nothing changes here until the new address works. */
export async function takeAlong(to: string): Promise<string> {
  const subscription = await currentSubscription();
  if (!subscription) return samePageOn(to);
  await checkIn(subscription);
  const ticket = await post<{ token: string; majlis: string[] }>("/api/move/ticket", { endpoint: subscription.endpoint });
  return `${to}/#${moveHash(ticket.token, { majlis: ticket.majlis, read: readStored })}`;
}

/** The iPhone app, once the one she added again works. */
export async function stopHere(): Promise<void> {
  const subscription = await currentSubscription();
  if (subscription) await forgetDevice(subscription);
}
