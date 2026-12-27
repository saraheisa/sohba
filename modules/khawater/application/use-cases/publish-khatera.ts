import { type AyahRange, normalizeRanges, rangesLabel } from "../../domain/ayah-range";
import { normalizeDisplayName } from "../../domain/author";
import { DomainError } from "../../domain/errors";
import { makeShortId, normalizeBody } from "../../domain/khatera";
import type { KhawaterDeps } from "../deps";
import { toView, type KhateraView } from "../views";

export interface PublishInput {
  ranges: AyahRange[];
  body: string;
  /** Null or empty: post without a name. */
  displayName: string | null;
  humanToken?: string | null;
  ip: string;
  /** «Chrome · Android», for «السجل». */
  device?: string;
  /** This browser's push device, if it has one: it gets no notification for its own khatera. */
  pushDevice?: string | null;
}

/**
 * «مراجعة أول خاطرة من كل جهاز» is hidden in the lantern for now, so a setting left on
 * from before can't hold posts with no switch to turn it off. Flip to bring it back.
 */
export const FIRST_POST_REVIEW_AVAILABLE = false;

export const PUBLISH_LIMITS = {
  perAuthor: { limit: 5, windowSeconds: 24 * 60 * 60 },
  perIp: { limit: 20, windowSeconds: 24 * 60 * 60 },
};

async function guardRate(deps: KhawaterDeps, key: string, rule: { limit: number; windowSeconds: number }) {
  const result = await deps.limiter.hit(key, rule);
  if (!result.ok) throw new DomainError("rate-limited", { retryAfter: result.retryAfter });
}

export async function publishKhatera(deps: KhawaterDeps, input: PublishInput): Promise<KhateraView> {
  // Validate everything before creating an author or spending a rate-limit hit.
  const ranges = normalizeRanges(input.ranges);
  const body = normalizeBody(input.body);
  const authorName = normalizeDisplayName(input.displayName);

  const { author, created } = await deps.identity.ensure();
  await guardRate(deps, `publish:ip:${input.ip}`, PUBLISH_LIMITS.perIp);
  await guardRate(deps, `publish:author:${author.id}`, PUBLISH_LIMITS.perAuthor);

  const published = created ? 0 : await deps.khawater.countByAuthor(author.id, ["published"]);
  if (deps.humanCheck.enabled() && published === 0) {
    if (!(await deps.humanCheck.verify(input.humanToken, input.ip))) throw new DomainError("human-check-failed");
  }

  const settings = await deps.settings.get();
  const review = FIRST_POST_REVIEW_AVAILABLE && settings.reviewFirstPosts;
  const status = review && published === 0 ? "pending" : "published";

  let khatera;
  for (let attempt = 0; ; attempt += 1) {
    try {
      khatera = await deps.khawater.create({
        shortId: makeShortId((size) => deps.ids.randomBytes(size)),
        authorId: author.id,
        authorName,
        body,
        ranges,
        status,
      });
      break;
    } catch (error) {
      // A short-id clash is astronomically rare; anything else is a real failure.
      if (attempt >= 2) throw error;
    }
  }

  if (authorName && authorName !== author.displayName) await deps.authors.setDisplayName(author.id, authorName);

  await deps.trail
    .add({
      kind: "khatera",
      khateraId: khatera.id,
      shortId: khatera.shortId,
      label: rangesLabel(khatera.ranges),
      authorId: author.id,
      name: authorName,
      device: input.device ?? "",
      ip: input.ip,
      reason: null,
    })
    .catch((error: unknown) => {
      deps.log.warn("trail-failed", { reason: error instanceof Error ? error.message : String(error) });
    });

  if (khatera.status === "published") {
    await deps.notifier.khateraPublished(khatera, { skipDevice: input.pushDevice }).catch((error: unknown) => {
      deps.log.warn("notify-failed", { reason: error instanceof Error ? error.message : String(error) });
    });
  }

  return toView(khatera, { authorId: author.id });
}
