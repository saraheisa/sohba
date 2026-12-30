import { z } from "zod";
import { fail, json, readJson } from "@/lib/http";
import { isDomainError, type DomainErrorCode } from "../domain/errors";
import { ProviderError } from "../infrastructure/quran/http";

const statusByCode: Partial<Record<DomainErrorCode, number>> = {
  "not-found": 404,
  "not-owner": 403,
  "human-check-failed": 403,
  "rate-limited": 429,
  "quran-unavailable": 503,
};

/** Turns any thrown error into a JSON response. Unknown errors are logged and hidden. */
export function errorResponse(error: unknown): Response {
  if (isDomainError(error)) return fail(statusByCode[error.code] ?? 400, error.code, error.details);
  if (error instanceof z.ZodError) return fail(400, "invalid-input");
  // By name too: the shared gateway may come from another bundle copy of the class.
  if (error instanceof ProviderError || (error instanceof Error && error.name === "ProviderError")) {
    console.warn("[khawater] quran provider failed", error.message);
    return fail(503, "quran-unavailable");
  }
  console.error("[khawater] unexpected error", error);
  return fail(500, "server-error");
}

/** Runs a handler and maps its errors; keeps every route to a few lines. */
export async function handle(work: () => Promise<Response>): Promise<Response> {
  try {
    return await work();
  } catch (error) {
    return errorResponse(error);
  }
}

export async function parseBody<T>(request: Request, schema: z.ZodType<T>, maxBytes = 16_384): Promise<T> {
  const body = await readJson(request, maxBytes);
  return schema.parse(body ?? {});
}

export { json };

export const rangeSchema = z.object({
  surah: z.number().int().min(1).max(114),
  from: z.number().int().min(1).max(286),
  to: z.number().int().min(1).max(286),
});

export const shortIdSchema = z.string().regex(/^[0-9A-Za-z]{8}$/);
