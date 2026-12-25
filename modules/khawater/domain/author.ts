import { DomainError } from "./errors";

/**
 * Whoever writes, loves or reports. Today every author is a guest tied to one device;
 * when login arrives a member author is added and guests are merged into it, so nothing
 * that points at an author has to change.
 */
export type AuthorKind = "guest" | "member";

export interface Author {
  id: string;
  kind: AuthorKind;
  /** The last name she posted with, to prefill the next one. Null until she posts with a name. */
  displayName: string | null;
  createdAt: Date;
}

/** Shown wherever a khatera was posted without a name. */
export const ANONYMOUS_NAME = "إحدى الصُحبة";

export const NAME_MIN = 2;
export const NAME_MAX = 30;

/** Trims, collapses spaces, and checks the length. Returns null for "post without a name". */
export function normalizeDisplayName(raw: string | null | undefined): string | null {
  if (raw === null || raw === undefined) return null;
  const name = raw.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim();
  if (name.length === 0) return null;
  if (name.length < NAME_MIN || name.length > NAME_MAX || /https?:|www\./i.test(name)) {
    throw new DomainError("name-invalid", { min: NAME_MIN, max: NAME_MAX });
  }
  return name;
}

export function shownName(name: string | null): string {
  return name ?? ANONYMOUS_NAME;
}

/** The letter in the round avatar; «؟» for anonymous. */
export function initialOf(name: string | null): string {
  if (!name) return "؟";
  return Array.from(name.replace(/^ال/, ""))[0] ?? "؟";
}
