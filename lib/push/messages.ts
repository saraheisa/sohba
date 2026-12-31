import { detail as monday } from "@/data/councils/monday";
import { detail as thursday } from "@/data/councils/thursday";
import { detail as tuesday } from "@/data/councils/tuesday";
import { detail as wednesday } from "@/data/councils/wednesday";
import { majlisPath, type MajlisSummary, type Session } from "@/data/majlis";
import { topicFor } from "@/lib/push/send";
import { fillTemplate, type TemplateValues } from "@/lib/push/template-text";
import { defaultTemplate } from "@/lib/push/templates";
import type { PushMessage, ReminderKind, SavedTemplates } from "@/lib/push/types";
import { formatCairoClock, getCairoParts } from "@/lib/schedule";

const sessionsBySlug: Record<string, Session[]> = {
  monday: monday.sessions,
  tuesday: tuesday.sessions,
  wednesday: wednesday.sessions,
  thursday: thursday.sessions,
};

function cairoToday(): string {
  const { year, month, day } = getCairoParts(new Date());
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * A scheduled reminder names only the session dated that day. Test and manual sends
 * (whose dayKey is not a date) name the next session on file.
 */
function sessionTitle(slug: string, dayKey: string): string | undefined {
  const sessions = sessionsBySlug[slug] ?? [];
  const session = /^\d{4}-\d{2}-\d{2}$/.test(dayKey)
    ? sessions.find((item) => item.date === dayKey)
    : sessions
        .filter((item) => item.date >= cairoToday())
        .sort((a, b) => a.date.localeCompare(b.date))[0];

  // Page titles may carry emoji or "_" separators that read badly in a notification.
  return session?.title
    .replace(/^[\p{Extended_Pictographic}\uFE0F\s]+/u, "")
    .replace(/\s*_\s*/g, " – ")
    .trim();
}

const MINUTE = 60;

export const reminderKindLabels: Record<ReminderKind, string> = {
  morning: "صباح يوم المجلس",
  soon: "قبلها بنص ساعة",
  now: "قبلها بدقيقة",
};

/**
 * The real reminder. `ttlSeconds` keeps a late device from getting it long after the
 * majlis began. `saved` is the admin's text (loadSavedTemplates), read
 * right before sending; stages without any use the default.
 */
export function reminderMessage(
  majlis: MajlisSummary,
  kind: ReminderKind,
  dayKey: string,
  ttlSeconds: number,
  saved: SavedTemplates,
): PushMessage {
  const url = majlisPath(majlis.slug);
  const tag = `${majlis.slug}-${kind}-${dayKey}`;
  const sentAt = new Date().toISOString();

  const session = sessionTitle(majlis.slug, dayKey);
  const values: TemplateValues = {
    الساعة: formatCairoClock(majlis.schedule),
    الموضوع: session ?? majlis.theme,
    "لقاء اليوم": session,
  };
  const fallback = defaultTemplate(majlis, kind, dayKey);
  const template = saved[kind] ?? fallback;
  // Custom text made only of an unannounced session title fills in to nothing; never send that blank.
  const payload = {
    title: fillTemplate(template.title, values) || fillTemplate(fallback.title, values),
    body: fillTemplate(template.body, values) || fillTemplate(fallback.body, values),
  };

  return {
    payload: { ...payload, url, tag, kind: "reminder", sentAt },
    ttl: Math.max(MINUTE, ttlSeconds),
    urgency: kind === "morning" ? "normal" : "high",
    // "soon" and "now" share a topic: a phone that was offline for both gets only the latest one.
    topic: topicFor(kind === "morning" ? tag : `${majlis.slug}-start-${dayKey}`),
  };
}

/** A clearly-labelled copy of a reminder, for one device only. Unique tag so every test alerts. */
export function testMessage(majlis: MajlisSummary, kind: ReminderKind, saved: SavedTemplates): PushMessage {
  const real = reminderMessage(majlis, kind, "test", 5 * MINUTE, saved);
  const tag = `test-${Date.now()}`;
  return {
    ...real,
    payload: { ...real.payload, title: `🧪 تجربة · ${real.payload.title}`, tag, kind: "test" },
    topic: undefined,
  };
}

export function pingMessage(): PushMessage {
  return {
    payload: {
      title: "🏮 الفانوس منوّر",
      body: "لو شايفة الرسالة دي، يبقى التنبيهات شغالة على الجهاز ده تمام.",
      url: "/",
      tag: `ping-${Date.now()}`,
      kind: "test",
      sentAt: new Date().toISOString(),
    },
    ttl: 5 * MINUTE,
    urgency: "high",
  };
}

export function welcomeMessage(): PushMessage {
  return {
    payload: {
      title: "التذكير اشتغل 🤍",
      body: "تذكيرات المجالس وجرعات الخير هتوصلكم أول بأول 🤍🌻",
      url: "/",
      tag: "welcome",
      kind: "welcome",
      sentAt: new Date().toISOString(),
    },
    ttl: 10 * MINUTE,
    urgency: "normal",
  };
}

export function announcementMessage(title: string, body: string, url: string): PushMessage {
  const tag = `announcement-${Date.now()}`;
  return {
    payload: { title, body, url, tag, kind: "announcement", sentAt: new Date().toISOString() },
    ttl: 12 * 60 * MINUTE,
    urgency: "normal",
    topic: topicFor(tag),
  };
}
