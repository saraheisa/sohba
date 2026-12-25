import { DomainError } from "./errors";

export const REPORT_REASONS = {
  inappropriate: "كلام مش مناسب",
  "wrong-ayah": "خطأ في الآية",
  duplicate: "متكررة",
  other: "حاجة تانية",
} as const;

export type ReportReason = keyof typeof REPORT_REASONS;

export function parseReason(value: unknown): ReportReason {
  if (typeof value === "string" && value in REPORT_REASONS) return value as ReportReason;
  throw new DomainError("invalid-reason");
}

export interface Report {
  id: string;
  khateraId: string;
  authorId: string | null;
  reason: ReportReason;
  createdAt: Date;
  resolvedAt: Date | null;
}

/** What an admin can do with a reported or held khatera in /lantern. */
export type ModerationAction = "hide" | "delete" | "ignore" | "approve";

export const MODERATION_ACTIONS: readonly ModerationAction[] = ["hide", "delete", "ignore", "approve"];

/** After this many open reports a khatera is hidden until an admin looks at it. */
export const AUTO_HIDE_REPORTS = 5;
