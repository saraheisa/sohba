import { DomainError } from "../../domain/errors";
import type { ModerationAction, ReportReason } from "../../domain/report";
import type { KhawaterDeps } from "../deps";
import { toView, type KhateraView } from "../views";

export interface ReportItem {
  khatera: KhateraView;
  reasons: Partial<Record<ReportReason, number>>;
  openReports: number;
  lastReportAt: string;
}

export interface ModerationQueue {
  reports: ReportItem[];
  /** First khawater waiting for approval while «مراجعة أول خاطرة» is on. */
  pending: KhateraView[];
  reviewFirstPosts: boolean;
}

const admin = { authorId: null };

export async function getModerationQueue(deps: KhawaterDeps): Promise<ModerationQueue> {
  const [reports, pending, settings] = await Promise.all([
    deps.khawater.openReports(50),
    deps.khawater.pending(50),
    deps.settings.get(),
  ]);
  return {
    reports: reports.map((item) => ({
      khatera: toView(item.khatera, admin),
      reasons: item.reasons,
      openReports: item.openReports,
      lastReportAt: item.lastReportAt.toISOString(),
    })),
    pending: pending.map((item) => toView(item, admin)),
    reviewFirstPosts: settings.reviewFirstPosts,
  };
}

/** Admin only. Every action closes the khatera's open reports. */
export async function moderate(deps: KhawaterDeps, khateraId: string, action: ModerationAction): Promise<void> {
  const khatera = await deps.khawater.findById(khateraId);
  if (!khatera) throw new DomainError("not-found");

  switch (action) {
    case "hide":
      await deps.khawater.update(khatera.id, { status: "hidden" });
      break;
    case "delete":
      await deps.khawater.update(khatera.id, { status: "deleted" });
      break;
    case "ignore":
      // Back in the feed if the reports had hidden it automatically.
      if (khatera.status === "hidden") await deps.khawater.update(khatera.id, { status: "published" });
      break;
    case "approve": {
      const updated = await deps.khawater.update(khatera.id, { status: "published" });
      if (updated && khatera.status === "pending") {
        await deps.notifier.khateraPublished(updated).catch(() => undefined);
      }
      break;
    }
  }
  await deps.khawater.resolveReports(khatera.id);
}
