import { getMajlisSummary, majlisCatalog, type MajlisSummary } from "@/data/majlis";
import type { MajlisTemplates } from "@/lib/admin/types";
import { upcomingReminders } from "@/lib/push/reminders";
import { pushStore } from "@/lib/push/store";
import { TEMPLATE_LIMITS, unknownPlaceholder } from "@/lib/push/template-text";
import { reminderKinds, type ReminderKind, type ReminderTemplate, type SavedTemplates } from "@/lib/push/types";

interface Voice {
  morning: string[];
  soon: string[];
  now: string[];
}

/** Lines written for what each majlis actually asks of the listener. They alternate from week to week. */
const voices: Record<string, Voice> = {
  monday: {
    morning: ["يومنا مع القرآن، نفهم ونتدبر سوا 🤍", "خلّي للقرآن مكان في يومك، وتعالي نتدبره سوا."],
    soon: ["هاتي مصحفك وحاجة تكتبي فيها ✍️", "جهّزي مصحفك، ولو عندك سؤال هاتيه معاكي للنقاش."],
    now: ["افتحي مصحفك وتعالي 🤍", "مستنيينك نتدبر ونتناقش سوا."],
  },
  tuesday: {
    morning: ["ساعة ونص ليكي ولبيتك، رتّبي يومك من بدري 🤍", "لقاء الدورة النهارده، ظبطي مواعيدك عشان تحضريه بمزاج."],
    soon: ["خلّصي اللي في إيدك، وهاتي مشروبك ونوتة ☕", "اللقاء ساعة ونص وفي النص استراحة، خدي مكان هادي."],
    now: ["خدي ركن هادي وتعالي ☕", "مستنيينك، ونوتتك جنبك."],
  },
  wednesday: {
    morning: ["التجويد بالتمرين، وحضورك هو اللي بيفرق 🌱", "النهارده تمرين للسان، تعالي اقري وصححي معانا."],
    soon: ["هاتي مصحفك وكوباية مية، وراجعي اللي أخدناه 📖", "جهّزي مصحفك ومكان تعرفي تقري فيه بصوت."],
    now: ["مصحفك معاكي؟ يلا نقرا 📖", "تعالي نصحح تلاوتنا سوا."],
  },
  thursday: {
    morning: ["نختم أسبوعنا بدرس يزوّد الإيمان 🤍", "الليلة لنا قعدة إيمانية، خليها في بالك."],
    soon: ["خلّصي مشاغلك وفضّي قلبك للدرس 🌙", "وضوء وركن هادي، وتعالي نختم الأسبوع على خير."],
    now: ["تعالي نختم أسبوعنا بذكر الله 🌙", "الدرس هيبدأ، مستنيينك."],
  },
};

const defaultVoice: Voice = {
  morning: ["النهارده هنجتمع على الخير، مكانك مستنيكي 🌿"],
  soon: ["جهّزي مكانك، اللقاء قرّب ✨"],
  now: ["يلا بينا، مستنيينك 🤍"],
};

/** Every default wording for one stage: the same template around each alternating line. */
function defaultVariants(majlis: MajlisSummary, kind: ReminderKind): ReminderTemplate[] {
  // No "in 30 minutes" wording: a late tick can send these late, but the clock time stays true.
  return (voices[majlis.slug] ?? defaultVoice)[kind].map(
    (line) =>
      ({
        morning: {
          title: `${majlis.title} النهارده 🌿`,
          body: `{الموضوع}\nالساعة {الساعة} بتوقيت القاهرة\n${line}`,
        },
        soon: {
          title: `${majlis.title} الساعة {الساعة} ⏳`,
          body: `📖 {لقاء اليوم}\n${line}`,
        },
        now: {
          title: `يلا، وقت ${majlis.title} 🤍`,
          body: `{الموضوع}\n${line}\nدوسي هنا هتلاقي رابط الدخول.`,
        },
      })[kind],
  );
}

/** The default wording for one occurrence; `dayKey` decides which alternating line it gets. */
export function defaultTemplate(majlis: MajlisSummary, kind: ReminderKind, dayKey: string): ReminderTemplate {
  const variants = defaultVariants(majlis, kind);
  let hash = 0;
  for (const char of `${dayKey}-${majlis.slug}-${kind}`) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return variants[hash % variants.length] as ReminderTemplate;
}

const metaKey = (slug: string) => `templates:${slug}`;

function isTemplate(value: unknown): value is ReminderTemplate {
  const item = value as Partial<ReminderTemplate> | null | undefined;
  return typeof item?.title === "string" && typeof item.body === "string" && Boolean(item.title && item.body);
}

/** Only the stages the admin customised. Unreadable data counts as "not customised", so a reminder still goes out. */
export async function loadSavedTemplates(slug: string): Promise<SavedTemplates> {
  const raw = await pushStore().getMeta(metaKey(slug));
  if (!raw) return {};
  try {
    const data = JSON.parse(raw) as Record<string, unknown> | null;
    const saved: SavedTemplates = {};
    for (const kind of reminderKinds) {
      const item = data?.[kind];
      if (isTemplate(item)) saved[kind] = { title: item.title, body: item.body };
    }
    return saved;
  } catch {
    return {};
  }
}

/** Stages left on a default wording are not stored, so they keep following the defaults. */
export async function saveTemplates(majlis: MajlisSummary, templates: Record<ReminderKind, ReminderTemplate>) {
  const custom: SavedTemplates = {};
  for (const kind of reminderKinds) {
    const { title, body } = templates[kind];
    const isDefault = defaultVariants(majlis, kind).some((item) => item.title === title && item.body === body);
    if (!isDefault) custom[kind] = { title, body };
  }
  await pushStore().setMeta(metaKey(majlis.slug), JSON.stringify(custom));
}

export async function resetTemplates(slug: string) {
  await pushStore().setMeta(metaKey(slug), "{}");
}

/** What the editor shows: the saved text, or the default the next reminder will really use. */
export async function editableTemplates(slug: string): Promise<MajlisTemplates | null> {
  const majlis = getMajlisSummary(slug);
  if (!majlis) return null;
  const saved = await loadSavedTemplates(slug);
  const upcoming = upcomingReminders(new Date(), majlisCatalog.length * reminderKinds.length * 8);
  const stage = (kind: ReminderKind) => {
    const next = upcoming.find((plan) => plan.majlis.slug === slug && plan.kind === kind);
    return saved[kind] ?? defaultTemplate(majlis, kind, next?.dayKey ?? "");
  };
  return {
    slug,
    templates: { morning: stage("morning"), soon: stage("soon"), now: stage("now") },
    custom: reminderKinds.filter((kind) => saved[kind]),
  };
}

type ParsedTemplates =
  | { ok: true; templates: Record<ReminderKind, ReminderTemplate> }
  | { ok: false; error: "invalid-template" | "empty-template" | "template-too-long" }
  | { ok: false; error: "unknown-placeholder"; placeholder: string };

/** Checks untrusted input. Rejects instead of trimming to size, so nobody saves a cut-off message unknowingly. */
export function parseTemplates(value: unknown): ParsedTemplates {
  const input = value as Record<string, Partial<Record<keyof ReminderTemplate, unknown>> | undefined> | null | undefined;
  const templates = {} as Record<ReminderKind, ReminderTemplate>;
  for (const kind of reminderKinds) {
    const item = input?.[kind];
    if (typeof item?.title !== "string" || typeof item.body !== "string") return { ok: false, error: "invalid-template" };
    const title = item.title.replace(/\s+/g, " ").trim();
    const body = item.body.replace(/\r\n?/g, "\n").trim();
    if (!title || !body) return { ok: false, error: "empty-template" };
    if (title.length > TEMPLATE_LIMITS.title || body.length > TEMPLATE_LIMITS.body) {
      return { ok: false, error: "template-too-long" };
    }
    const placeholder = unknownPlaceholder(`${title}\n${body}`);
    if (placeholder) return { ok: false, error: "unknown-placeholder", placeholder };
    templates[kind] = { title, body };
  }
  return { ok: true, templates };
}
