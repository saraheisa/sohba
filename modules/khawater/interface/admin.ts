import { guardAdmin } from "@/lib/admin/session";
import { fail } from "@/lib/http";
import { isKhawaterEnabled, khawaterDeps } from "../container";
import type { KhawaterDeps } from "../application/deps";

/** Start of every خواطر route under /api/lantern: admin session plus the feature switch. */
export async function adminRoute(request: Request): Promise<KhawaterDeps | Response> {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  if (!isKhawaterEnabled()) return fail(503, "khawater-off");
  return khawaterDeps();
}
