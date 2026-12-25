import type { LanternOverview, MajlisTemplates } from "@/lib/admin/types";
import type { DispatchLog, ReminderKind, ReminderTemplate } from "@/lib/push/types";
import type { AppSettings } from "@/modules/khawater/application/ports/repositories";
import type { ModerationQueue } from "@/modules/khawater/application/use-cases/moderation";
import type { AyatView } from "@/modules/khawater/application/views";
import type { AyahRange } from "@/modules/khawater/domain/ayah-range";
import type { ModerationAction } from "@/modules/khawater/domain/report";

export interface PlannedDay {
  day: string;
  range: AyahRange;
  reciterId: string;
  notify: boolean;
}

export class LanternError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly data: Record<string, unknown> = {},
  ) {
    super(code);
  }
}

async function request<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  }).catch(() => {
    throw new LanternError(0, "network");
  });
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) throw new LanternError(response.status, String(data.error ?? "unknown"), data);
  return data as T;
}

export const lanternApi = {
  unlock: (password: string) => request<{ unlocked: boolean }>("/api/lantern/session", "POST", { password }),
  lock: () => request<{ unlocked: boolean }>("/api/lantern/session", "DELETE"),
  overview: () => request<LanternOverview>("/api/lantern/overview"),
  testDevice: (endpoint: string, kind: ReminderKind | "ping", majlis?: string) =>
    request<{ ok: boolean; log: DispatchLog }>("/api/lantern/test", "POST", { endpoint, kind, majlis }),
  tick: () => request<{ dispatched: number; logs: DispatchLog[] }>("/api/lantern/tick", "POST"),
  broadcast: (
    body:
      | { type: "reminder"; majlis: string; kind: ReminderKind; confirm: number }
      | { type: "announcement"; title: string; body: string; majlis?: string; confirm: number },
  ) => request<{ ok: boolean; log: DispatchLog }>("/api/lantern/broadcast", "POST", body),
  templates: () => request<{ majalis: MajlisTemplates[] }>("/api/lantern/templates"),
  saveTemplates: (majlis: string, templates: Record<ReminderKind, ReminderTemplate>) =>
    request<{ majlis: MajlisTemplates }>("/api/lantern/templates", "PUT", { majlis, templates }),
  resetTemplates: (majlis: string) =>
    request<{ majlis: MajlisTemplates }>("/api/lantern/templates", "DELETE", { majlis }),

  // ── خواطر ──
  khawaterSettings: () =>
    request<{ settings: AppSettings; reciters: { id: string; name: string }[] }>("/api/lantern/khawater/settings"),
  saveKhawaterSettings: (patch: Partial<AppSettings>) =>
    request<{ settings: AppSettings }>("/api/lantern/khawater/settings", "PUT", patch),
  dailyAyat: () => request<{ today: string; items: PlannedDay[] }>("/api/lantern/khawater/daily-ayah"),
  previewAyat: (range: string) =>
    request<{ ayat: AyatView }>(`/api/lantern/khawater/daily-ayah?${new URLSearchParams({ preview: range })}`),
  saveDailyAyah: (body: { day: string; range: AyahRange; notify: boolean }) =>
    request<{ saved: PlannedDay }>("/api/lantern/khawater/daily-ayah", "POST", body),
  removeDailyAyah: (day: string) => request<{ ok: boolean }>("/api/lantern/khawater/daily-ayah", "DELETE", { day }),
  reports: () => request<ModerationQueue>("/api/lantern/khawater/reports"),
  moderate: (id: string, action: ModerationAction) =>
    request<ModerationQueue>("/api/lantern/khawater/reports", "POST", { id, action }),
};

/** Turns any admin API failure into a short, friendly line. */
export function lanternErrorText(error: unknown): string {
  if (!(error instanceof LanternError)) return "حاجة غريبة حصلت. جرّبي تاني.";
  switch (error.code) {
    case "network":
      return "النت فصل من الفانوس. اتأكدي من الاتصال.";
    case "locked":
      return "الجلسة خلصت. افتحي الركن تاني.";
    case "cross-origin":
      return "الطلب جه من مكان غريب، فاترفض.";
    case "push-not-configured":
      return "مفاتيح VAPID مش متظبطة على السيرفر.";
    case "device-not-registered":
      return "الجهاز ده مش متسجل. فعّلي التنبيهات عليه الأول.";
    case "confirm-mismatch":
      return `الرقم اتغيّر، دلوقتي فيه ${String(error.data.recipients ?? "؟")} جهاز. أكّدي تاني.`;
    case "no-recipients":
      return "مفيش ولا جهاز مشترك هنا لسه.";
    case "empty-announcement":
      return "العنوان والرسالة الاتنين لازم يتكتبوا.";
    case "empty-template":
      return "كل تذكير محتاج عنوان ونص.";
    case "template-too-long":
      return "في رسالة أطول من المسموح. قصّريها شوية.";
    case "unknown-placeholder":
      return `${String(error.data.placeholder ?? "{؟}")} مش كلمة متغيّرة معروفة. راجعي الأقواس.`;
    case "khawater-off":
      return "خواطر محتاجة DATABASE_URL على السيرفر الأول.";
    case "invalid-range":
      return "هذه الآيات غير موجودة في السورة.";
    case "too-many-ayat":
      return "آية اليوم أقصاها ١٠ آيات.";
    case "invalid-day":
      return "هذا اليوم غير صحيح.";
    case "unknown-reciter":
      return "هذا القارئ غير موجود في القائمة.";
    case "quran-unavailable":
      return "مصادر القرآن غير متاحة حاليًا.";
    case "slow-down":
      return `استني ${String(error.data.retryAfter ?? "شوية")} ثانية.`;
    default:
      return `ما نفعش (${error.code}).`;
  }
}

const relative = new Intl.RelativeTimeFormat("ar-EG", { numeric: "auto" });

export function fromNow(iso: string, now: number): string {
  const seconds = Math.round((Date.parse(iso) - now) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return relative.format(seconds, "second");
  if (abs < 3600) return relative.format(Math.round(seconds / 60), "minute");
  if (abs < 86_400) return relative.format(Math.round(seconds / 3600), "hour");
  return relative.format(Math.round(seconds / 86_400), "day");
}

const localClock = new Intl.DateTimeFormat("ar-EG-u-nu-latn", { weekday: "long", hour: "numeric", minute: "2-digit" });

export function localTime(iso: string): string {
  return localClock.format(new Date(iso));
}
