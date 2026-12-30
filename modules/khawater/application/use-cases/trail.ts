import { TRAIL_PAGE_SIZE, type TrailEntry } from "../../domain/trail";
import type { KhawaterDeps } from "../deps";

export interface TrailRow extends Omit<TrailEntry, "createdAt"> {
  createdAt: string;
  /** Short, stable tag for the device's guest identity, to tell people apart. */
  person: string | null;
  /** How many of the listed rows came from the same device identity. */
  sameDevice: number;
}

/** «السجل»: newest first. Second secret page only. */
export async function listTrail(deps: KhawaterDeps): Promise<TrailRow[]> {
  const entries = await deps.trail.list(TRAIL_PAGE_SIZE);
  const perAuthor = new Map<string, number>();
  for (const entry of entries) {
    if (entry.authorId) perAuthor.set(entry.authorId, (perAuthor.get(entry.authorId) ?? 0) + 1);
  }
  return entries.map((entry) => ({
    ...entry,
    createdAt: entry.createdAt.toISOString(),
    person: entry.authorId ? entry.authorId.slice(0, 8) : null,
    sameDevice: entry.authorId ? (perAuthor.get(entry.authorId) ?? 1) : 1,
  }));
}
