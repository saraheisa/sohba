import { getMajlisSummary, majlisCatalog, type MajlisSummary } from "@/data/majlis";
import { guardAdmin } from "@/lib/admin/session";
import { fail, json, readJson } from "@/lib/http";
import { editableTemplates, parseTemplates, resetTemplates, saveTemplates } from "@/lib/push/templates";

/** The reminder text of every majlis, for the editor. */
export async function GET(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  return json({ ok: true, majalis: await Promise.all(majlisCatalog.map((majlis) => editableTemplates(majlis.slug))) });
}

function majlisIn(body: Record<string, unknown> | null): MajlisSummary | undefined {
  return typeof body?.majlis === "string" ? getMajlisSummary(body.majlis) : undefined;
}

/** Saves the three texts of one majlis. The next reminder to go out uses them. */
export async function PUT(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const body = await readJson(request);
  const majlis = majlisIn(body);
  if (!body || !majlis) return fail(400, "unknown-majlis");
  const parsed = parseTemplates(body.templates);
  if (!parsed.ok) {
    return fail(400, parsed.error, "placeholder" in parsed ? { placeholder: parsed.placeholder } : {});
  }

  await saveTemplates(majlis, parsed.templates);
  return json({ ok: true, majlis: await editableTemplates(majlis.slug) });
}

/** Back to the default texts for one majlis. */
export async function DELETE(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const majlis = majlisIn(await readJson(request));
  if (!majlis) return fail(400, "unknown-majlis");
  await resetTemplates(majlis.slug);
  return json({ ok: true, majlis: await editableTemplates(majlis.slug) });
}
