import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { fail, isSameOrigin } from "@/lib/http";

export const ADMIN_COOKIE = "sohba_lantern";
const SESSION_HOURS = 8;

function password(): string {
  return process.env.NOTIFY_ADMIN_PASSWORD ?? "";
}

/** Derived from the password, so changing the password signs everyone out. */
function signingKey(): Buffer {
  return createHmac("sha256", process.env.ADMIN_SESSION_SECRET || password()).update("sohba-lantern-v2").digest();
}

function sign(value: string): string {
  return createHmac("sha256", signingKey()).update(value).digest("base64url");
}

function same(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function adminConfigured(): boolean {
  return password().length >= 8;
}

export function passwordMatches(candidate: string): boolean {
  if (!adminConfigured()) return false;
  // Compare digests so the comparison takes the same time whatever the length.
  const digest = (value: string) => createHmac("sha256", "sohba-compare").update(value).digest("base64url");
  return same(digest(candidate), digest(password()));
}

export function issueSession(): { value: string; maxAge: number } {
  const expires = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
  const body = `${expires}.${randomBytes(12).toString("base64url")}`;
  return { value: `${body}.${sign(body)}`, maxAge: SESSION_HOURS * 60 * 60 };
}

export function sessionValid(token: string | undefined): boolean {
  if (!token || !adminConfigured()) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [expires, nonce, signature] = parts as [string, string, string];
  if (!same(sign(`${expires}.${nonce}`), signature)) return false;
  return Number(expires) > Date.now();
}

export const adminCookieOptions = {
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export async function isAdmin(): Promise<boolean> {
  return sessionValid((await cookies()).get(ADMIN_COOKIE)?.value);
}

/**
 * Every admin route starts with this. Returns an error response to send back,
 * or null when the request may go ahead.
 */
export async function guardAdmin(request: Request): Promise<Response | null> {
  if (request.method !== "GET" && !isSameOrigin(request)) return fail(403, "cross-origin");
  if (!(await isAdmin())) return fail(401, "locked");
  return null;
}
