/**
 * Every rule the feature enforces fails with one of these codes. The interface layer maps
 * them to HTTP statuses and Arabic messages; nothing else needs to know about them.
 */
export type DomainErrorCode =
  | "invalid-range"
  | "too-many-ayat"
  | "too-many-ranges"
  | "body-too-short"
  | "body-too-long"
  | "name-invalid"
  | "not-found"
  | "not-owner"
  | "human-check-failed"
  | "rate-limited"
  | "invalid-reason"
  | "invalid-day"
  | "unknown-reciter"
  | "quran-unavailable";

export class DomainError extends Error {
  constructor(
    readonly code: DomainErrorCode,
    readonly details: Record<string, unknown> = {},
  ) {
    super(code);
    this.name = "DomainError";
  }
}

/**
 * Checked by name as well: Next.js can bundle this module twice (page and route layers), and
 * shared adapters may throw the other copy's class.
 */
export const isDomainError = (value: unknown): value is DomainError =>
  value instanceof DomainError ||
  (value instanceof Error && value.name === "DomainError" && typeof (value as DomainError).code === "string");
