import { randomUUID } from "node:crypto";
import { pushStore } from "@/lib/push/store";
import type { EventLog } from "../application/ports/services";

const labels: Record<string, string> = {
  "quran-fallback": "خواطر: مصدر القرآن الأساسي وقع، واشتغل الاحتياطي",
  "quran-unavailable": "خواطر: مصدرين القرآن الاتنين مش شغالين",
  "notify-failed": "خواطر: التنبيه ما اتحطش في الطابور",
  "auto-hidden": "خواطر: خاطرة اتخفت لوحدها من كتر البلاغات",
};

const lastWritten = new Map<string, number>();
const QUIET_MS = 10 * 60 * 1000;

/**
 * Logs to the console always, and to the lantern logbook at most once per event every
 * 10 minutes, so a provider outage doesn't flood Redis.
 */
export class LanternEventLog implements EventLog {
  warn(event: string, detail: Record<string, unknown> = {}) {
    console.warn(`[khawater] ${event}`, detail);
    const now = Date.now();
    if (now - (lastWritten.get(event) ?? 0) < QUIET_MS) return;
    lastWritten.set(event, now);
    void pushStore()
      .appendLog({
        id: randomUUID(),
        at: new Date(now).toISOString(),
        source: "khawater",
        label: labels[event] ?? `خواطر: ${event}`,
        audience: "—",
        sent: 0,
        failed: 1,
        removed: 0,
        errors: [JSON.stringify(detail).slice(0, 300)],
      })
      .catch(() => undefined);
  }
}

export class ConsoleEventLog implements EventLog {
  warn(event: string, detail: Record<string, unknown> = {}) {
    console.warn(`[khawater] ${event}`, detail);
  }
}
