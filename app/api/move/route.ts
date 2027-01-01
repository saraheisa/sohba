import { SITE_URL, siteMove } from "@/lib/site";
import { hasMovedAway } from "@/lib/push/move";
import { pushStore } from "@/lib/push/store";
import { isPushEndpoint } from "@/lib/push/validate";
import { fail, isSameOrigin, json, readJson } from "@/lib/http";

/** Asked by pages on any address but SITE_URL: is this one being left, and has this subscription moved already? */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail(403, "cross-origin");
  if (!siteMove(request.headers.get("host"))) return json({ ok: true, to: null, moved: false });

  const endpoint = (await readJson(request))?.endpoint;
  const moved =
    isPushEndpoint(endpoint) && !(await pushStore().findDeviceByEndpoint(endpoint)) && (await hasMovedAway([endpoint]));
  return json({ ok: true, to: SITE_URL, moved });
}
