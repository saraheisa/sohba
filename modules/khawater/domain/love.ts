/** «وصلتني»: tap as often as you like. The client batches taps; the server caps each batch. */
export const MAX_LOVES_PER_REQUEST = 50;

export function clampLoveDelta(delta: unknown): number {
  const value = typeof delta === "number" && Number.isFinite(delta) ? Math.floor(delta) : 0;
  return Math.max(0, Math.min(MAX_LOVES_PER_REQUEST, value));
}
