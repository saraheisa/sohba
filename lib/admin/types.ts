import type { ConfigIssue } from "@/lib/push/config";
import type { StoreKind } from "@/lib/push/store/types";
import type { DispatchLog } from "@/lib/push/types";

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
  };
  upcoming: { key: string; at: string; label: string }[];
  logs: DispatchLog[];
}
