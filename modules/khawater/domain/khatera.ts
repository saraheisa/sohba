import type { AyahRange } from "./ayah-range";
import { DomainError } from "./errors";

export type KhateraStatus = "pending" | "published" | "hidden" | "deleted";

export interface Khatera {
  id: string;
  /** 8 characters, used in share links: /k/<shortId>. */
  shortId: string;
  authorId: string;
  /** Name shown on this khatera; null means posted without a name. */
  authorName: string | null;
  body: string;
  ranges: AyahRange[];
  loveCount: number;
  status: KhateraStatus;
  createdAt: Date;
  updatedAt: Date;
}

export const BODY_MIN = 10;
export const BODY_MAX = 1000;

const linkPattern = /(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|net|org|me|io|ly|link|xyz|app)\b\S*/gi;

/**
 * Cleans what she typed: no control characters, no links (anonymous posting makes links
 * the main spam risk), at most two blank lines in a row. Then checks the length.
 */
export function normalizeBody(raw: string): string {
  const body = raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "")
    .replace(linkPattern, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (body.length < BODY_MIN) throw new DomainError("body-too-short", { min: BODY_MIN });
  if (body.length > BODY_MAX) throw new DomainError("body-too-long", { max: BODY_MAX });
  return body;
}

export function isVisible(khatera: Pick<Khatera, "status">): boolean {
  return khatera.status === "published";
}

const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

/** 62^8 ≈ 2·10^14 ids; the database's unique index catches the rare clash. */
export function makeShortId(random: (size: number) => Uint8Array): string {
  const bytes = random(8);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

export function isShortId(value: string): boolean {
  return /^[0-9A-Za-z]{8}$/.test(value);
}
