import { DomainError } from "../../domain/errors";
import { isShortId, isVisible } from "../../domain/khatera";
import { clampLoveDelta } from "../../domain/love";
import { AUTO_HIDE_REPORTS, type ReportReason } from "../../domain/report";
import type { KhawaterDeps } from "../deps";

export const LOVE_LIMIT = { limit: 300, windowSeconds: 60 };
export const REPORT_LIMIT = { limit: 10, windowSeconds: 60 * 60 };
export const SHARE_CHANNELS = ["whatsapp", "copy", "native", "story"] as const;
export type ShareChannel = (typeof SHARE_CHANNELS)[number];

async function visibleByShortId(deps: KhawaterDeps, shortId: string) {
  if (!isShortId(shortId)) throw new DomainError("not-found");
  const khatera = await deps.khawater.findByShortId(shortId);
  if (!khatera || !isVisible(khatera)) throw new DomainError("not-found");
  return khatera;
}

/** «وصلتني»: adds a batch of taps. Returns the new total. */
export async function addLoves(deps: KhawaterDeps, shortId: string, delta: unknown): Promise<number> {
  const count = clampLoveDelta(delta);
  const khatera = await visibleByShortId(deps, shortId);
  if (count === 0) return khatera.loveCount;

  const { author } = await deps.identity.ensure();
  const allowed = await deps.limiter.hit(`love:${author.id}`, LOVE_LIMIT);
  if (!allowed.ok) throw new DomainError("rate-limited", { retryAfter: allowed.retryAfter });

  const total = await deps.khawater.addLoves(khatera.id, author.id, count);
  if (total === null) throw new DomainError("not-found");
  return total;
}

export async function reportKhatera(deps: KhawaterDeps, shortId: string, reason: ReportReason, ip: string): Promise<void> {
  const khatera = await visibleByShortId(deps, shortId);
  const author = await deps.identity.current();
  const allowed = await deps.limiter.hit(`report:${author?.id ?? ip}`, REPORT_LIMIT);
  if (!allowed.ok) throw new DomainError("rate-limited", { retryAfter: allowed.retryAfter });

  const open = await deps.khawater.addReport(khatera.id, author?.id ?? null, reason);
  if (open >= AUTO_HIDE_REPORTS) {
    await deps.khawater.update(khatera.id, { status: "hidden" });
    deps.log.warn("auto-hidden", { shortId, reports: open });
  }
}

export async function recordShare(deps: KhawaterDeps, shortId: string, channel: string): Promise<void> {
  if (!(SHARE_CHANNELS as readonly string[]).includes(channel)) return;
  const khatera = await visibleByShortId(deps, shortId);
  await deps.khawater.recordShare(khatera.id, channel);
}
