import { type AyahRange, normalizeRanges } from "../../domain/ayah-range";
import { normalizeDisplayName } from "../../domain/author";
import { DomainError } from "../../domain/errors";
import { isShortId, normalizeBody, type Khatera } from "../../domain/khatera";
import type { KhateraPatch } from "../ports/repositories";
import type { KhawaterDeps } from "../deps";
import { toView, type KhateraView } from "../views";

/** Finds a khatera that the current device wrote, or fails without saying whether it exists. */
async function ownKhatera(deps: KhawaterDeps, shortId: string): Promise<{ khatera: Khatera; authorId: string }> {
  if (!isShortId(shortId)) throw new DomainError("not-found");
  const [author, khatera] = await Promise.all([deps.identity.current(), deps.khawater.findByShortId(shortId)]);
  if (!khatera || khatera.status === "deleted") throw new DomainError("not-found");
  if (!author || author.id !== khatera.authorId) throw new DomainError("not-owner");
  return { khatera, authorId: author.id };
}

export interface EditInput {
  shortId: string;
  body?: string;
  ranges?: AyahRange[];
  /** Undefined keeps the current name; null or "" posts without a name. */
  displayName?: string | null;
}

export async function editKhatera(deps: KhawaterDeps, input: EditInput): Promise<KhateraView> {
  const { khatera, authorId } = await ownKhatera(deps, input.shortId);
  const patch: KhateraPatch = {};
  if (input.body !== undefined) patch.body = normalizeBody(input.body);
  if (input.ranges !== undefined) patch.ranges = normalizeRanges(input.ranges);
  if (input.displayName !== undefined) patch.authorName = normalizeDisplayName(input.displayName);

  const updated = await deps.khawater.update(khatera.id, patch);
  if (!updated) throw new DomainError("not-found");
  return toView(updated, { authorId });
}

/** Soft delete: the row stays for reports and loves, but nobody sees it again. */
export async function deleteKhatera(deps: KhawaterDeps, shortId: string): Promise<void> {
  const { khatera } = await ownKhatera(deps, shortId);
  await deps.khawater.update(khatera.id, { status: "deleted" });
}
