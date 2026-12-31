"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { majlisCatalog } from "@/data/majlis";
import {
  PushFlowError,
  detectEnvironment,
  errorText,
  fetchPublicKey,
  forgetDevice,
  registerWorker,
  selfTest,
  subscribe,
  subscriptionMatchesKey,
  syncDevice,
  type PushEnvironment,
} from "@/lib/push/client";

export type PushPhase = "checking" | "server-off" | "off" | "on" | "denied";
export type PushBusy = "enable" | "disable" | "save" | "test" | null;
export type PushNotice = "welcome-sent" | "welcome-failed" | "moved" | "test-sent" | "saved" | "disabled" | null;

export interface ReceivedPush {
  title: string;
  at: number;
}

const allSlugs = majlisCatalog.map((majlis) => majlis.slug);

const noSubscribe = () => () => {};

/**
 * This device's own copy of which gatherings it wants. Sent with every sync, so if the
 * server ever loses its record (wiped disk, restored backup), the device re-registers
 * with its real choice instead of silently falling back to "all of them".
 */
const CHOICE_KEY = "sohba-push-majlis";

function savedChoice(): string[] | undefined {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(CHOICE_KEY) ?? "null");
    return Array.isArray(value) && value.every((slug) => allSlugs.includes(slug)) ? (value as string[]) : undefined;
  } catch {
    return undefined;
  }
}

function rememberChoice(choice: string[]): void {
  try {
    window.localStorage.setItem(CHOICE_KEY, JSON.stringify(choice));
  } catch {
    // private mode: the server copy still works
  }
}

/** Same idea for the new-khawater switch. Missing means off. */
const KHAWATER_KEY = "sohba-push-khawater";

function savedKhawater(): boolean | undefined {
  try {
    const value = window.localStorage.getItem(KHAWATER_KEY);
    return value === "1" ? true : value === "0" ? false : undefined;
  } catch {
    return undefined;
  }
}

function rememberKhawater(on: boolean): void {
  try {
    window.localStorage.setItem(KHAWATER_KEY, on ? "1" : "0");
  } catch {
    // private mode: the server copy still works
  }
}

function remember(result: { majlis: string[]; khawater: boolean }): void {
  rememberChoice(result.majlis);
  rememberKhawater(result.khawater);
}

/**
 * The whole lifecycle of "notifications on this device", shared by the public opt-in
 * card and the admin page: support detection, worker registration, permission,
 * subscription, server sync (self-healing on every visit), key rotation, and tests.
 */
export function usePushDevice() {
  const environment = useSyncExternalStore<PushEnvironment | "server">(noSubscribe, detectEnvironment, () => "server");
  const [phase, setPhase] = useState<PushPhase>("checking");
  const [busy, setBusy] = useState<PushBusy>(null);
  const [majlis, setMajlis] = useState<string[]>(allSlugs);
  const [khawater, setKhawater] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<PushNotice>(null);
  const [received, setReceived] = useState<ReceivedPush | null>(null);
  const [refresh, setRefresh] = useState(0);

  const registration = useRef<ServiceWorkerRegistration | null>(null);
  const publicKey = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const subscription = useRef<PushSubscription | null>(null);

  // Look at what this browser already has and reconcile it with the server.
  useEffect(() => {
    if (environment !== "supported") return;
    let cancelled = false;

    void (async () => {
      try {
        const reg = await registerWorker();
        registration.current = reg;
        let key: Uint8Array<ArrayBuffer>;
        try {
          key = await fetchPublicKey();
        } catch (failure) {
          if (!cancelled && failure instanceof PushFlowError && failure.code === "server-off") setPhase("server-off");
          else throw failure;
          return;
        }
        publicKey.current = key;

        let current = await reg.pushManager.getSubscription();
        const permission = Notification.permission;

        if (current && permission !== "granted") {
          // Permission was revoked in the browser settings: this subscription is dead.
          await forgetDevice(current);
          current = null;
        }
        if (!current) {
          subscription.current = null;
          if (!cancelled) {
            setMajlis(savedChoice() ?? allSlugs);
            setKhawater(savedKhawater() ?? false);
            setPhase(permission === "denied" ? "denied" : "off");
          }
          return;
        }

        let previousEndpoint: string | null = null;
        if (!subscriptionMatchesKey(current, key)) {
          // The server's keys changed. Permission is already granted, so no prompt.
          const renewed = await subscribe(reg, key);
          current = renewed.subscription;
          previousEndpoint = renewed.previousEndpoint;
        }

        const result = await syncDevice(current, { previousEndpoint, majlis: savedChoice(), khawater: savedKhawater() });
        remember(result);
        subscription.current = current;
        if (result.welcome === "moved" && !cancelled) setNotice("moved");
        if (!cancelled) {
          setMajlis(result.majlis);
          setKhawater(result.khawater);
          setPhase("on");
        }
      } catch (failure) {
        if (cancelled) return;
        setError(errorText(failure));
        setPhase(subscription.current ? "on" : "off");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [environment, refresh]);

  // Hear back from the service worker when a push lands in this browser.
  useEffect(() => {
    if (environment !== "supported") return;
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; title?: string } | null;
      if (data?.type === "sohba:push-received") setReceived({ title: data.title ?? "", at: Date.now() });
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [environment]);

  // Re-check when the user changes the permission in the browser while the page is open.
  useEffect(() => {
    if (environment !== "supported" || !navigator.permissions?.query) return;
    let status: PermissionStatus | null = null;
    const onChange = () => setRefresh((value) => value + 1);
    void navigator.permissions
      .query({ name: "notifications" })
      .then((result) => {
        status = result;
        result.addEventListener("change", onChange);
      })
      .catch(() => undefined);
    return () => status?.removeEventListener("change", onChange);
  }, [environment]);

  const run = useCallback(async (kind: Exclude<PushBusy, null>, task: () => Promise<void>) => {
    setBusy(kind);
    setError(null);
    setNotice(null);
    if (kind === "test") setReceived(null);
    try {
      await task();
    } catch (failure) {
      if (failure instanceof PushFlowError && failure.code === "denied") setPhase("denied");
      setError(errorText(failure));
    } finally {
      setBusy(null);
    }
  }, []);

  /** Call from a click handler. */
  const enable = useCallback(
    (choice: string[] = majlis, wantKhawater: boolean = khawater) =>
      run("enable", async () => {
        const reg = registration.current ?? (await registerWorker());
        const key = publicKey.current ?? (await fetchPublicKey());
        registration.current = reg;
        publicKey.current = key;
        let { subscription: created, previousEndpoint } = await subscribe(reg, key);
        let result = await syncDevice(created, { majlis: choice, khawater: wantKhawater, previousEndpoint, welcome: true });
        if (result.welcome === "gone") {
          // The push service rejected this brand-new subscription (it happens, rarely) and
          // the server dropped it. Never report "on" for a dead subscription: get a fresh
          // one once (permission is granted by now, so no prompt), and verify it again.
          await created.unsubscribe().catch(() => undefined);
          created = (await subscribe(reg, key)).subscription;
          result = await syncDevice(created, { majlis: choice, khawater: wantKhawater, welcome: true });
          if (result.welcome === "gone") {
            await created.unsubscribe().catch(() => undefined);
            throw new PushFlowError("push-service", "fresh subscription rejected twice");
          }
        }
        subscription.current = created;
        remember(result);
        setMajlis(result.majlis);
        setKhawater(result.khawater);
        setPhase("on");
        setNotice(
          result.welcome === "sent"
            ? "welcome-sent"
            : result.welcome === "moved"
              ? "moved"
              : result.welcome === "failed"
                ? "welcome-failed"
                : null,
        );
      }),
    [khawater, majlis, run],
  );

  const disable = useCallback(
    () =>
      run("disable", async () => {
        const current = subscription.current ?? (await registration.current?.pushManager.getSubscription()) ?? null;
        if (current) await forgetDevice(current);
        subscription.current = null;
        setPhase("off");
        setNotice("disabled");
      }),
    [run],
  );

  const saveMajlis = useCallback(
    (choice: string[], wantKhawater: boolean = khawater) => {
      setMajlis(choice);
      setKhawater(wantKhawater);
      const current = subscription.current;
      // Nothing left to hear about: keep the stored choice; the card asks to pick one or turn off.
      if (!current || (choice.length === 0 && !wantKhawater)) return Promise.resolve();
      return run("save", async () => {
        const result = await syncDevice(current, { majlis: choice, khawater: wantKhawater });
        remember(result);
        setMajlis(result.majlis);
        setKhawater(result.khawater);
        setNotice("saved");
      });
    },
    [khawater, run],
  );

  const test = useCallback(
    () =>
      run("test", async () => {
        const current = subscription.current;
        if (!current) throw new PushFlowError("not-registered");
        const result = await selfTest(current);
        if (!result.ok) throw new PushFlowError("unknown", result.errors.join(", "));
        setNotice("test-sent");
      }),
    [run],
  );

  return {
    environment,
    phase,
    busy,
    majlis,
    /** Whether this device gets a push for each new khatera. */
    khawater,
    error,
    notice,
    received,
    /** The live subscription of this browser, for admin device tests. */
    currentSubscription: () => subscription.current,
    enable,
    disable,
    saveMajlis,
    test,
    clearReceived: () => setReceived(null),
    setError,
  };
}

export type PushDevice = ReturnType<typeof usePushDevice>;
