/**
 * Keyset pagination cursor: the sort value and id of the last item on the page.
 * Opaque to clients (base64url JSON), validated on the way back in.
 */
export interface Cursor {
  value: number;
  id: string;
}

export function encodeCursor(cursor: Cursor): string {
  return Buffer.from(JSON.stringify([cursor.value, cursor.id])).toString("base64url");
}

export function decodeCursor(raw: string): Cursor | null {
  if (raw.length > 200) return null;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    if (!Array.isArray(parsed) || parsed.length !== 2) return null;
    const [value, id] = parsed as unknown[];
    if (typeof value !== "number" || !Number.isFinite(value)) return null;
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return null;
    return { value, id };
  } catch {
    return null;
  }
}
