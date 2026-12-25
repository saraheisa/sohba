export const LOADING_ATTR = "data-loading";

export function setDocumentLoading(loading: boolean) {
  if (loading) document.documentElement.setAttribute(LOADING_ATTR, "true");
  else document.documentElement.removeAttribute(LOADING_ATTR);
}

export function isRouteContentReady() {
  const root = document.querySelector(".app-content");
  if (!root) return false;
  if (document.querySelector("template[id^='B:']")) return false;
  if (root.querySelector("[aria-busy='true']")) return false;
  // Pages outside PageFrame (the خواطر screens) mark their root with data-page-shell.
  return Boolean(root.querySelector(".page-shell, [data-page-shell]"));
}

export function isModifiedClick(event: MouseEvent) {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
}

export function navigationTargetFromClick(event: MouseEvent) {
  if (event.defaultPrevented || isModifiedClick(event)) return null;

  const anchor = (event.target as Element | null)?.closest("a");
  if (!anchor) return null;
  if (anchor.target && anchor.target !== "_self") return null;
  if (anchor.hasAttribute("download")) return null;

  const href = anchor.getAttribute("href");
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
    return null;
  }

  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  if (url.pathname === window.location.pathname && url.search === window.location.search) {
    return null;
  }

  return url;
}
