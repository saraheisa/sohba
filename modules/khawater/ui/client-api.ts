import type { AyahRange } from "../domain/ayah-range";
import type { ReportReason } from "../domain/report";
import type { Verse, VersesResult } from "../domain/verse";
import type { FeedResult } from "../application/use-cases/read-khawater";
import type { KhateraView, KhateraWithAyat } from "../application/views";

/** Browser-side calls to /api/khawater. Errors carry the server's code for the Arabic message. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly details: Record<string, unknown> = {},
  ) {
    super(code);
  }
}

async function call<T>(url: string, method = "GET", body?: unknown, keepalive = false): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      keepalive,
    });
  } catch {
    throw new ApiError(0, "network");
  }
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) throw new ApiError(response.status, String(data.error ?? "unknown"), data);
  return data as T;
}

export const khawaterApi = {
  feed: (sort: string, cursor?: string | null) =>
    call<FeedResult>(`/api/khawater?${new URLSearchParams({ sort, ...(cursor ? { cursor } : {}) })}`),
  get: (shortId: string) => call<{ khatera: KhateraWithAyat }>(`/api/khawater/${shortId}`),
  publish: (input: { ranges: AyahRange[]; body: string; displayName: string | null; humanToken?: string | null }) =>
    call<{ khatera: KhateraView }>("/api/khawater", "POST", input),
  edit: (shortId: string, input: { ranges?: AyahRange[]; body?: string; displayName?: string | null }) =>
    call<{ khatera: KhateraView }>(`/api/khawater/${shortId}`, "PATCH", input),
  remove: (shortId: string) => call<{ ok: true }>(`/api/khawater/${shortId}`, "DELETE"),
  love: (shortId: string, count: number) =>
    call<{ total: number }>(`/api/khawater/${shortId}/loves`, "POST", { count }, true),
  report: (shortId: string, reason: ReportReason) => call<{ ok: true }>(`/api/khawater/${shortId}/report`, "POST", { reason }),
  share: (shortId: string, channel: string) =>
    call<{ ok: true }>(`/api/khawater/${shortId}/share`, "POST", { channel }, true).catch(() => undefined),
  verses: (range: string) => call<VersesResult>(`/api/khawater/quran?${new URLSearchParams({ range })}`),
  search: (q: string) => call<{ verses: Verse[] }>(`/api/khawater/quran?${new URLSearchParams({ q })}`),
};

/** One short line for any failure, in the app's voice. */
export function errorText(error: unknown): string {
  const code = error instanceof ApiError ? error.code : "unknown";
  switch (code) {
    case "network":
      return "مفيش نت";
    case "body-too-short":
      return "اكتبي كلمتين كمان";
    case "body-too-long":
      return "الخاطرة أطول من ١٠٠٠ حرف";
    case "name-invalid":
      return "الاسم من ٢ لـ ٣٠ حرف";
    case "too-many-ayat":
      return "أقصى حاجة ٤٠ آية";
    case "too-many-ranges":
      return "اختاري آيات أقل";
    case "invalid-range":
      return "اختاري آية الأول";
    case "rate-limited":
      return "استني شوية وحاولي تاني";
    case "human-check-failed":
      return "التحقق ما نجحش، حاولي تاني";
    case "not-owner":
    case "not-found":
      return "الخاطرة دي مش موجودة";
    case "quran-unavailable":
      return "الآيات مش راضية تحمّل دلوقتي";
    case "khawater-off":
      return "خواطر لسه مش شغالة هنا";
    default:
      return "حصلت مشكلة، حاولي تاني";
  }
}
