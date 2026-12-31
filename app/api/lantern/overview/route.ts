import { majlisCatalog } from "@/data/majlis";
import { guardAdmin } from "@/lib/admin/session";
import type { LanternOverview } from "@/lib/admin/types";
import { json } from "@/lib/http";
import { SITE_HOST, oldSiteHosts } from "@/lib/site";
import { configIssues, pushConfigured } from "@/lib/push/config";
import { LAST_TICK_META } from "@/lib/push/dispatch";
import { reminderKindLabels } from "@/lib/push/messages";
import { upcomingReminders } from "@/lib/push/reminders";
import { pushStore, storeMayBeEphemeral } from "@/lib/push/store";

export async function GET(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const store = pushStore();
  const [devices, logs, lastTick] = await Promise.all([
    store.listDevices(),
    store.recentLogs(12),
    store.getMeta(LAST_TICK_META),
  ]);

  // Records from before the move carry no host, and all of them were made on the old address.
  const moved = devices.filter((device) => device.site === SITE_HOST).length;
  const issues = configIssues();
  if (storeMayBeEphemeral()) {
    issues.push({
      level: "warning",
      message: "الاشتراكات محفوظة على ديسك ممكن يتمسح مع كل نشر. حطّي UPSTASH_REDIS_REST_URL/TOKEN أو PUSH_DATA_DIR على ديسك ثابت.",
    });
  }

  const overview: LanternOverview = {
    ok: true,
    pushConfigured: pushConfigured(),
    store: store.kind,
    issues,
    lastTick,
    totals: {
      devices: devices.length,
      byMajlis: majlisCatalog.map((majlis) => ({
        slug: majlis.slug,
        title: majlis.title,
        devices: devices.filter((device) => device.majlis.includes(majlis.slug)).length,
      })),
      byLabel: Object.entries(
        devices.reduce<Record<string, number>>((acc, device) => {
          acc[device.label] = (acc[device.label] ?? 0) + 1;
          return acc;
        }, {}),
      ).map(([label, count]) => ({ label, count })),
      move: oldSiteHosts().length > 0 ? { moved, waiting: devices.length - moved } : null,
    },
    upcoming: upcomingReminders(new Date(), 6).map((plan) => ({
      key: plan.key,
      at: plan.at.toISOString(),
      label: `${plan.majlis.title} · ${reminderKindLabels[plan.kind]}`,
    })),
    logs,
  };
  return json(overview);
}
