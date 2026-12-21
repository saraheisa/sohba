import type { MajlisSummary } from "@/data/majlis";
import { majlisPath } from "@/data/majlis";
import { topicFor } from "@/lib/push/send";
import type { PushMessage, ReminderKind } from "@/lib/push/types";
import { formatCairoClock } from "@/lib/schedule";

const morningLines = [
  "صباح الخير 🌿 النهارده لقاء حلو مستنيكي، خلّي قلبك جاهز.",
  "صباح النور 🤍 يوم المجلس يوم دافي.. جهّزي نيتك وتعالي.",
  "صباح الورد 🌸 النهارده هنجتمع على الخير، مكانك مستنيكي.",
];

const soonLines = [
  "باقي نص ساعة ✨ خدي نفسك، وجهّزي مكانك.. المجلس قرّب.",
  "نص ساعة ونلتقي 🌙 رتّبي وقتك، اللقاء هيبدأ كمان شوية.",
  "المجلس قرّب 💛 باقي نص ساعة، مستنيينك بكل حب.",
];

const nowLines = [
  "دقيقة واحدة ونبدأ 🌟 ادخلي، مكانك مستنيكي.",
  "المجلس هيبدأ دلوقتي 🤍 يلا بينا، اللقاء على وشك.",
  "لحظة ونلتقي ✨ افتحي الرابط، المجلس هيبدأ.",
];

function pickLine(lines: string[], seed: string): string {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return lines[hash % lines.length] ?? lines[0] ?? "";
}

const MINUTE = 60;

export const reminderKindLabels: Record<ReminderKind, string> = {
  morning: "صباح يوم المجلس",
  soon: "قبلها بنص ساعة",
  now: "قبلها بدقيقة",
};

/**
 * The real reminder. `ttlSeconds` keeps a late device from getting "starts in a minute"
 * an hour after the majlis began.
 */
export function reminderMessage(
  majlis: MajlisSummary,
  kind: ReminderKind,
  dayKey: string,
  ttlSeconds: number,
): PushMessage {
  const clock = formatCairoClock(majlis.schedule);
  const url = majlisPath(majlis.slug);
  const tag = `${majlis.slug}-${kind}-${dayKey}`;
  const seed = `${dayKey}-${majlis.slug}-${kind}`;
  const sentAt = new Date().toISOString();

  const payload =
    kind === "morning"
      ? {
          title: `${majlis.title} النهارده 🌿`,
          body: `${pickLine(morningLines, seed)} ${majlis.theme} · ${clock} بتوقيت القاهرة`,
        }
      : kind === "soon"
        ? { title: `${majlis.title} بعد نص ساعة ✨`, body: `${pickLine(soonLines, seed)} ${clock} بتوقيت القاهرة` }
        : { title: `${majlis.title} هيبدأ دلوقتي 🌙`, body: `${pickLine(nowLines, seed)} ${majlis.theme}` };

  return {
    payload: { ...payload, url, tag, kind: "reminder", sentAt },
    ttl: Math.max(MINUTE, ttlSeconds),
    urgency: kind === "morning" ? "normal" : "high",
    topic: topicFor(tag),
  };
}

/** A clearly-labelled copy of a reminder, for one device only. Unique tag so every test alerts. */
export function testMessage(majlis: MajlisSummary, kind: ReminderKind): PushMessage {
  const real = reminderMessage(majlis, kind, "test", 5 * MINUTE);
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
      body: "هنفكرك يوم المجلس الصبح، وقبله بنص ساعة، وقبله بدقيقة.",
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
