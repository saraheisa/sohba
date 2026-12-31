import { NextResponse, type NextRequest } from "next/server";
import { onNewSite, siteMove } from "@/lib/site";

/**
 * The last step of a move: SITE_MOVE=everyone sends every page of the old address to the
 * new one. In the gentle step before it, the browser decides (components/SiteMove.tsx),
 * because only the browser knows whether it holds a push subscription.
 */
export function proxy(request: NextRequest) {
  if (siteMove(request.headers.get("host")) !== "everyone") return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  // A device that still gets reminders here takes its one-time token along.
  if (request.cookies.has("sohba_device")) {
    // In a header, because the route sees the address from before a rewrite.
    const headers = new Headers(request.headers);
    headers.set("x-move-path", pathname + search);
    return NextResponse.rewrite(new URL("/api/move/go", request.url), { request: { headers } });
  }
  // no-store: browsers remember a permanent redirect, and this one must stay reversible.
  return NextResponse.redirect(onNewSite(pathname + search), { status: 308, headers: { "Cache-Control": "no-store" } });
}

export const config = {
  // Pages only. /api keeps the cron and the old address's subscriptions working, and a
  // redirected /sw.js (like any path with a dot, skipped here) would break its reminders.
  matcher: ["/((?!api/|_next/|.*\\.).*)"],
};
