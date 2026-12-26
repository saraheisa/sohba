/**
 * The private record behind «السجل»: who posted or reported what, from which device.
 * Only the second secret page reads it. Name, short id and label are snapshots taken at
 * the time, so the record still reads correctly after an edit or a delete.
 */
export type TrailKind = "khatera" | "report";

export interface NewTrailEntry {
  kind: TrailKind;
  khateraId: string;
  shortId: string;
  /** Ayah label at the time, such as «الشرح · ٥–٦». */
  label: string;
  authorId: string | null;
  /** The name she posted or reported under; null for no name. */
  name: string | null;
  /** «Chrome · Android», from the browser's user agent. */
  device: string;
  ip: string;
  /** Report reason, for reports. */
  reason: string | null;
}

export interface TrailEntry extends NewTrailEntry {
  id: string;
  createdAt: Date;
}

export const TRAIL_PAGE_SIZE = 200;
