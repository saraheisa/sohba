import { cookies } from "next/headers";
import { moveHash } from "@/lib/move-hash";
import { fail } from "@/lib/http";
import { onNewSite, siteMove } from "@/lib/site";
import { DEVICE_COOKIE, readDeviceId } from "@/lib/push/devices";
import { issueMoveToken } from "@/lib/push/move";
import { pushConfigured } from "@/lib/push/config";
import { pushStore } from "@/lib/push/store";

/** SITE_MOVE=everyone: proxy.ts sends a subscribed device through here, so its token goes along. */
export async function GET(request: Request) {
  if (siteMove(request.headers.get("host")) !== "everyone") return fail(404, "not-moving");

  const target = onNewSite(request.headers.get("x-move-path") ?? "/");
  const id = readDeviceId((await cookies()).get(DEVICE_COOKIE)?.value);
  // Reminders keep coming from the old address either way, so a store hiccup must not block the page.
  const device = id && pushConfigured() ? await pushStore().getDevice(id).catch(() => null) : null;
  if (device) target.hash = moveHash(issueMoveToken(device), { majlis: device.majlis });

  return new Response(null, { status: 307, headers: { Location: target.href, "Cache-Control": "no-store" } });
}
