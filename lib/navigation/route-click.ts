export interface AnchorNavigationCheckInput {
  href: string | null | undefined;
  currentPathname: string;
  currentSearch?: string;
  target?: string | null;
  hasDownloadAttr?: boolean;
  metaKey?: boolean;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  button?: number;
}

/**
 * Pure helper deciding whether clicking a link represents an internal
 * App Router route navigation that should trigger the top progress bar.
 */
export function shouldTriggerNavigationProgress(
  input: AnchorNavigationCheckInput
): boolean {
  if (
    input.metaKey ||
    input.ctrlKey ||
    input.shiftKey ||
    input.altKey ||
    (typeof input.button === "number" && input.button !== 0)
  ) {
    return false;
  }

  if (input.target && input.target !== "" && input.target !== "_self") {
    return false;
  }

  if (input.hasDownloadAttr) {
    return false;
  }

  const rawHref = typeof input.href === "string" ? input.href.trim() : "";
  if (
    !rawHref ||
    rawHref.startsWith("#") ||
    rawHref.startsWith("mailto:") ||
    rawHref.startsWith("tel:") ||
    rawHref.startsWith("javascript:")
  ) {
    return false;
  }

  // Reject cross-origin absolute URLs
  let parsed: URL;
  try {
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(rawHref)) {
      parsed = new URL(rawHref);
      const baseOrigin =
        typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
      if (parsed.origin !== baseOrigin) {
        return false;
      }
    } else {
      parsed = new URL(rawHref, "http://localhost:3000");
    }
  } catch {
    return false;
  }

  if (parsed.pathname.startsWith("/api/")) {
    return false;
  }

  const currentSearch = input.currentSearch
    ? input.currentSearch.startsWith("?")
      ? input.currentSearch
      : `?${input.currentSearch}`
    : "";

  // Same route path & query string (e.g. #hash anchor or duplicate active tab click)
  if (parsed.pathname === input.currentPathname && parsed.search === currentSearch) {
    return false;
  }

  return true;
}
