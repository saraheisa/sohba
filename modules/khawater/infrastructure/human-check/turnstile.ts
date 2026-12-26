import { z } from "zod";
import type { HumanCheck } from "../../application/ports/services";
import { fetchJson, type FetchLike } from "../quran/http";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const resultSchema = z.object({ success: z.boolean() });

/** Cloudflare Turnstile, checked on a device's first khatera. */
export class TurnstileCheck implements HumanCheck {
  constructor(
    private readonly secret: string,
    private readonly fetcher: FetchLike = (input, init) => fetch(input, init),
  ) {}

  enabled() {
    return true;
  }

  async verify(token: string | null | undefined, ip: string): Promise<boolean> {
    if (!token || token.length > 2048) return false;
    const body = new URLSearchParams({ secret: this.secret, response: token });
    if (ip && ip !== "unknown") body.set("remoteip", ip);
    try {
      const raw = await fetchJson<unknown>(this.fetcher, "turnstile", VERIFY_URL, { method: "POST", body });
      return resultSchema.parse(raw).success;
    } catch {
      return false;
    }
  }
}

/** Used when no Turnstile keys are set (local development). */
export class NoHumanCheck implements HumanCheck {
  enabled() {
    return false;
  }

  async verify() {
    return true;
  }
}
