import { guardAdmin } from "@/lib/admin/session";
import { sijill } from "@/lib/admin/sijill";
import { fail } from "@/lib/http";
import { isKhawaterEnabled, khawaterDeps } from "../container";
import type { KhawaterDeps } from "../application/deps";

async function open(denied: Response | null): Promise<KhawaterDeps | Response> {
  if (denied) return denied;
  if (!isKhawaterEnabled()) return fail(503, "khawater-off");
  return khawaterDeps();
}

/** Start of every خواطر route under /api/lantern: lantern session plus the feature switch. */
export function adminRoute(request: Request): Promise<KhawaterDeps | Response> {
  return guardAdmin(request).then(open);
}

/** Start of every خواطر route under /api/sijill: «السجل» session plus the feature switch. */
export function sijillRoute(request: Request): Promise<KhawaterDeps | Response> {
  return sijill.guard(request).then(open);
}
