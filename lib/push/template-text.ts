/** Placeholder rules for reminder templates. No server imports: the admin editor uses this file too. */

export const TEMPLATE_LIMITS = { title: 80, body: 300 } as const;

/** Written in templates as {الساعة}, and filled in when the reminder is sent. */
export interface TemplateValues {
  الساعة: string;
  /** That day's session title, or the majlis theme when none is announced. */
  الموضوع: string;
  /** That day's session title. When none is announced, the whole line holding it is left out. */
  "لقاء اليوم": string | undefined;
}

export const templatePlaceholders: { name: keyof TemplateValues; hint: string }[] = [
  { name: "الساعة", hint: "ميعاد المجلس بتوقيت القاهرة" },
  { name: "الموضوع", hint: "عنوان لقاء اليوم، أو موضوع المجلس لو مفيش عنوان معلن" },
  { name: "لقاء اليوم", hint: "عنوان لقاء اليوم، ولو مش معلن السطر كله بيختفي" },
];

const pattern = /\{([^{}\n]*)\}/g;
const known = new Set<string>(templatePlaceholders.map((item) => item.name));

/** The first {…} or stray bracket we could not fill in, so a typo is caught on save and not by the subscribers. */
export function unknownPlaceholder(text: string): string | null {
  for (const match of text.matchAll(pattern)) {
    if (!known.has((match[1] ?? "").trim())) return match[0];
  }
  return text.replace(pattern, "").match(/[{}]/)?.[0] ?? null;
}

export function fillTemplate(text: string, values: TemplateValues): string {
  const lines: string[] = [];
  for (const line of text.split("\n")) {
    let missing = false;
    const filled = line.replace(pattern, (whole, name: string) => {
      const key = name.trim();
      if (!known.has(key)) return whole;
      const value = values[key as keyof TemplateValues];
      if (!value) missing = true;
      return value ?? "";
    });
    if (!missing) lines.push(filled);
  }
  return lines.join("\n").trim();
}
