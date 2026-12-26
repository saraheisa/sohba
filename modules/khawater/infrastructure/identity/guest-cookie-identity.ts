import { createHmac, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { Author } from "../../domain/author";
import type { AuthorRepository } from "../../application/ports/repositories";
import type { IdentityProvider } from "../../application/ports/services";

export const GUEST_COOKIE = "sohba_guest";
const ONE_YEAR = 365 * 24 * 60 * 60;

/**
 * A guest is a random 32-byte token in an HttpOnly cookie. Only its HMAC is stored, so a
 * database leak can't be replayed as someone's cookie. Clearing cookies keeps her khawater
 * but she can no longer edit them from that device.
 *
 * Magic link login later: a MagicLinkIdentity implements the same port, and on first
 * sign-in the guest author found here is merged into the member author.
 */
export class GuestCookieIdentity implements IdentityProvider {
  private cached: Promise<Author | null> | null = null;

  constructor(
    private readonly authors: AuthorRepository,
    private readonly secret: string,
  ) {}

  hash(token: string): string {
    return createHmac("sha256", this.secret).update(token).digest("base64url");
  }

  private async token(): Promise<string | null> {
    const value = (await cookies()).get(GUEST_COOKIE)?.value;
    return value && /^[A-Za-z0-9_-]{43}$/.test(value) ? value : null;
  }

  current(): Promise<Author | null> {
    this.cached ??= (async () => {
      const token = await this.token();
      return token ? this.authors.findByDeviceTokenHash(this.hash(token)) : null;
    })();
    return this.cached;
  }

  /** Only call from a route handler or server action: it may set the cookie. */
  async ensure(): Promise<{ author: Author; created: boolean }> {
    const existing = await this.current();
    if (existing) return { author: existing, created: false };

    const token = randomBytes(32).toString("base64url");
    const author = await this.authors.create({ kind: "guest", displayName: null, deviceTokenHash: this.hash(token) });
    (await cookies()).set(GUEST_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: ONE_YEAR,
    });
    this.cached = Promise.resolve(author);
    return { author, created: true };
  }
}
