export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // Never send reminders from a build machine, and allow turning the loop off
  // (e.g. serverless hosts, where only the external cron should drive reminders).
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (process.env.PUSH_SCHEDULER === "off") return;
  const { startReminderLoop } = await import("@/lib/push/scheduler");
  startReminderLoop();
}
