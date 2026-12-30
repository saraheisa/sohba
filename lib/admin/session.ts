import { createGate } from "@/lib/admin/gate";

export const ADMIN_COOKIE = "sohba_lantern";

const lantern = createGate({
  cookie: ADMIN_COOKIE,
  password: () => process.env.NOTIFY_ADMIN_PASSWORD ?? "",
  salt: "sohba-lantern-v2",
  hours: 8,
});

export const adminConfigured = lantern.configured;
export const passwordMatches = lantern.passwordMatches;
export const issueSession = lantern.issueSession;
export const sessionValid = lantern.sessionValid;
export const adminCookieOptions = lantern.cookieOptions;
export const isAdmin = lantern.isUnlocked;

/**
 * Every admin route starts with this. Returns an error response to send back,
 * or null when the request may go ahead.
 */
export const guardAdmin = lantern.guard;
