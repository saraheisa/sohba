import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { fail, isSameOrigin } from "@/lib/http";

interface GateOptions {
  cookie: string;
  /** Read on every call, so a changed env value takes effect without a rebuild. */
  password: () => string;
  /** Separates one gate's sessions from another's, even with a shared secret. */
  salt: string;
  hours: number;
}

function same(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * A password-only door: the lantern uses one, «السجل» another. Sessions are signed
 * cookies derived from the password, so changing the password signs everyone out.
 */
export function createGate({ cookie, password, salt, hours }: GateOptions) {
  const signingKey = () => createHmac("sha256", process.env.ADMIN_SESSION_SECRET || password()).update(salt).digest();
  const sign = (value: string) => createHmac("sha256", signingKey()).update(value).digest("base64url");

  const configured = () => password().length >= 8;

  const passwordMatches = (candidate: string) => {
    if (!configured()) return false;
    // Compare digests so the comparison takes the same time whatever the length.
    const digest = (value: string) => createHmac("sha256", "sohba-compare").update(value).digest("base64url");
    return same(digest(candidate), digest(password()));
  };

  const issueSession = () => {
    const expires = Date.now() + hours * 60 * 60 * 1000;
    const body = `${expires}.${randomBytes(12).toString("base64url")}`;
    return { value: `${body}.${sign(body)}`, maxAge: hours * 60 * 60 };
  };

  const sessionValid = (token: string | undefined) => {
    if (!token || !configured()) return false;
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    const [expires, nonce, signature] = parts as [string, string, string];
    if (!same(sign(`${expires}.${nonce}`), signature)) return false;
    return Number(expires) > Date.now();
  };

  const cookieOptions = {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };

  const isUnlocked = async () => sessionValid((await cookies()).get(cookie)?.value);

  /** Returns an error response to send back, or null when the request may go ahead. */
  const guard = async (request: Request): Promise<Response | null> => {
    if (request.method !== "GET" && !isSameOrigin(request)) return fail(403, "cross-origin");
    if (!(await isUnlocked())) return fail(401, "locked");
    return null;
  };

  return { cookie, configured, passwordMatches, issueSession, sessionValid, cookieOptions, isUnlocked, guard };
}
