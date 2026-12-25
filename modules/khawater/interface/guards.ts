import { clientIp, fail, isSameOrigin } from "@/lib/http";
import { isKhawaterEnabled, khawaterDeps } from "../container";
import type { KhawaterDeps } from "../application/deps";

/**
 * Common start of every public خواطر route: feature on, same-origin for writes.
 * Returns the request's dependencies, or a response to send back instead.
 */
export function openRoute(request: Request): { deps: KhawaterDeps; ip: string } | Response {
  if (!isKhawaterEnabled()) return fail(503, "khawater-off");
  if (request.method !== "GET" && !isSameOrigin(request)) return fail(403, "cross-origin");
  return { deps: khawaterDeps(), ip: clientIp(request) };
}
