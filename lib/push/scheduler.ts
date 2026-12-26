import { dispatchDueReminders } from "@/lib/push/dispatch";
import { runKhawaterJobs } from "@/modules/khawater/container";

const holder = globalThis as { sohbaReminderTimer?: ReturnType<typeof setInterval> };

/**
 * Checks for due reminders every 30 seconds while this server is running.
 * Hosts that put idle servers to sleep (Render free tier) also need the external
 * cron on /api/notify/tick, which both wakes the server and runs the same check.
 */
export function startReminderLoop(): void {
  if (holder.sohbaReminderTimer) return;

  const tick = () => {
    dispatchDueReminders().catch((error: unknown) => {
      console.error("[push] reminder dispatch failed", error);
    });
    runKhawaterJobs().catch((error: unknown) => {
      console.error("[khawater] notification jobs failed", error);
    });
  };

  holder.sohbaReminderTimer = setInterval(tick, 30_000);
  holder.sohbaReminderTimer.unref?.();
  setTimeout(tick, 5_000).unref?.();
}
