import type { ConfigIssue } from "@/lib/push/config";
import type { StoreKind } from "@/lib/push/store/types";
import type { DispatchLog, ReminderKind, ReminderTemplate } from "@/lib/push/types";

/** GET /api/lantern/overview */
export interface LanternOverview {
  ok: true;
  pushConfigured: boolean;
  store: StoreKind;
  issues: ConfigIssue[];
  lastTick: string | null;
  totals: {
    devices: number;
    byMajlis: { slug: string; title: string; devices: number }[];
    byLabel: { label: string; count: number }[];
    /** While the site is moving: devices on the new address, and still on an old one. */
    move: { moved: number; waiting: number } | null;
  };
  upcoming: { key: string; at: string; label: string }[];
  logs: DispatchLog[];
}

/** One majlis in GET /api/lantern/templates, and the answer to PUT and DELETE. */
export interface MajlisTemplates {
  slug: string;
  templates: Record<ReminderKind, ReminderTemplate>;
  /** Stages with saved text; the others show their default. */
  custom: ReminderKind[];
}
