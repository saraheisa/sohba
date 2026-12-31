export type ReminderKind = "morning" | "soon" | "now";

export const reminderKinds: readonly ReminderKind[] = ["morning", "soon", "now"];

/** Editable text of one reminder. May hold placeholders: see lib/push/template-text.ts. */
export interface ReminderTemplate {
  title: string;
  body: string;
}

/** The stages an admin customised for one majlis; a missing stage uses its default. */
export type SavedTemplates = Partial<Record<ReminderKind, ReminderTemplate>>;

export interface PushKeys {
  p256dh: string;
  auth: string;
}

/** What the browser hands us (PushSubscription.toJSON()). */
export interface BrowserSubscription {
  endpoint: string;
  keys: PushKeys;
}

/** One subscribed browser, as stored on the server. */
export interface DeviceRecord extends BrowserSubscription {
  id: string;
  /** Majlis slugs this device wants reminders for. */
  majlis: string[];
  /** Wants a push for each new khatera. Off unless she ticks it; missing means off. */
  khawater?: boolean;
  /** Short human label such as "Chrome · macOS". Never the raw user agent. */
  label: string;
  createdAt: string;
  updatedAt: string;
  /** Host it subscribed on. Missing on records from before the move to joinsohba.com. */
  site?: string;
}

export type MessageKind = "reminder" | "test" | "welcome" | "announcement" | "khatera" | "daily-ayah";

/** The JSON the service worker receives. Keep in sync with public/sw.js. */
export interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag: string;
  kind: MessageKind;
  sentAt: string;
}

export interface PushMessage {
  payload: PushPayload;
  /** Seconds the push service may hold the message for an offline device. */
  ttl: number;
  urgency: "very-low" | "low" | "normal" | "high";
  /** Lets the push service replace an undelivered message with the same topic. */
  topic?: string;
}

export type SendStatus = "ok" | "gone" | "rejected" | "error";

export interface SendReport {
  sent: number;
  failed: number;
  removed: number;
  errors: string[];
}

export type DispatchSource = "scheduler" | "broadcast" | "device-test" | "khawater";

export interface DispatchLog extends SendReport {
  id: string;
  at: string;
  source: DispatchSource;
  label: string;
  audience: string;
}
