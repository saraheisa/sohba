/** Browser side of the move to the new address: what this page knows, and what she brought along. */
import { readMoveHash, type MoveArrival } from "@/lib/move-hash";

export type SiteMoveState =
  /** Not known yet. */
  | { status: "checking"; arrived: boolean }
  /** This is the site's address, or no move is on. */
  | { status: "home"; arrived: boolean }
  /** An old address, on its way to the new one. */
  | { status: "leaving"; arrived: boolean }
  /** An old address she stays on for now: she has reminders here, or this is the installed app. */
  | { status: "staying"; arrived: boolean; to: string; moved: boolean; subscribed: boolean };

const TOKEN_KEY = "sohba-move-token";

export const checking: SiteMoveState = { status: "checking", arrived: false };
let state: SiteMoveState = checking;
const listeners = new Set<() => void>();

export const siteMoveStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get: () => state,
  set(next: SiteMoveState) {
    state = next;
    for (const listener of listeners) listener();
  },
};

/** Keeps what the old address passed along, then cleans the link so she can share it. */
export function captureArrival(): MoveArrival | null {
  const arrival = readMoveHash(window.location.hash);
  if (!arrival) return null;
  window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  try {
    window.localStorage.setItem(TOKEN_KEY, arrival.token);
    for (const [key, value] of Object.entries(arrival.prefs)) {
      // A choice she already made on this address is newer than the one she brings.
      if (window.localStorage.getItem(key) === null) window.localStorage.setItem(key, value);
    }
  } catch {
    // private mode: no push there either
  }
  return arrival;
}

export function pendingMoveToken(): string | undefined {
  try {
    return window.localStorage.getItem(TOKEN_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

/** The token stays for another try until the old device is gone, or the server no longer accepts it. */
export function settleMove(welcome: "sent" | "moved" | "failed" | "gone" | "skipped"): void {
  if (welcome === "failed" || welcome === "gone") return;
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // nothing was kept
  }
  if (state.arrived) siteMoveStore.set({ ...state, arrived: false });
}
