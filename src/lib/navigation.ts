const SAFE_BASE_ORIGIN = "http://reposphere.local";

/**
 * Validates post-auth `?next=` redirect targets so only same-site relative paths
 * starting with a single `/` are permitted. Rejects absolute URLs, protocol-relative
 * `//` paths, backslashes, schemes (`javascript:`, `http:`), and control characters.
 */
export function sanitizeNextPath(rawNext: string | null | undefined): string {
  if (!rawNext || typeof rawNext !== "string") {
    return "/";
  }

  const trimmed = rawNext.trim();
  if (trimmed.length === 0) {
    return "/";
  }

  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\]/.test(trimmed)) {
    return "/";
  }

  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/";
  }

  try {
    const parsed = new URL(trimmed, SAFE_BASE_ORIGIN);
    if (parsed.origin !== SAFE_BASE_ORIGIN) {
      return "/";
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/";
  }
}

export function buildLoginRedirectPath(pathname: string, search = ""): string {
  const candidate = sanitizeNextPath(`${pathname}${search}`);
  if (candidate === "/" || candidate === "/login" || candidate === "/auth") {
    return "/login";
  }
  return `/login?next=${encodeURIComponent(candidate)}`;
}
