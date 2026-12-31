/** What an old address passes to the new one, after the # so it never reaches a server log. */

/** localStorage keys that travel. The new address ignores any other. */
const carried = ["sohba-push-majlis", "sohba-push-khawater"] as const;

type Prefs = Partial<Record<(typeof carried)[number], string>>;

export interface MoveArrival {
  token: string;
  prefs: Prefs;
}

/** `read` is the old address's localStorage; the server's copy of the majlis choice wins over it. */
export function moveHash(token: string, { majlis, read }: { majlis: string[]; read?: (key: string) => string | null }): string {
  const prefs: Prefs = {};
  for (const key of carried) {
    const value = read?.(key);
    if (value) prefs[key] = value;
  }
  prefs["sohba-push-majlis"] = JSON.stringify(majlis);
  return new URLSearchParams({ move: token, prefs: JSON.stringify(prefs) }).toString();
}

export function readMoveHash(hash: string): MoveArrival | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const token = params.get("move");
  if (!token) return null;
  const prefs: Prefs = {};
  try {
    const raw = JSON.parse(params.get("prefs") ?? "{}") as Record<string, unknown> | null;
    for (const key of carried) {
      const value = raw?.[key];
      if (typeof value === "string" && value.length < 500) prefs[key] = value;
    }
  } catch {
    // The token alone is enough; she can pick the majalis again.
  }
  return { token, prefs };
}
