/**
 * Lightweight zero-dependency Sentry envelope reporter for browser errors.
 * Keeps client bundles minimal (~1.5 kB) and becomes a safe no-op when
 * VITE_SENTRY_DSN is unset or malformed.
 */
interface ParsedDsn {
  envelopeUrl: string;
  publicKey: string;
}

function parseSentryDsn(raw: string | undefined): ParsedDsn | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    const publicKey = url.username;
    const projectId = url.pathname.replace(/^\/+/, "");
    if (!publicKey || !projectId || !url.host) return null;
    return {
      envelopeUrl: `${url.protocol}//${url.host}/api/${projectId}/envelope/?sentry_key=${encodeURIComponent(publicKey)}&sentry_version=7`,
      publicKey,
    };
  } catch {
    return null;
  }
}

let activeDsn: ParsedDsn | null = null;
let listenersAttached = false;

export function initFrontendSentry(): boolean {
  activeDsn = parseSentryDsn(import.meta.env.VITE_SENTRY_DSN);
  if (!activeDsn || import.meta.env.MODE === "test") {
    return false;
  }

  if (!listenersAttached && typeof window !== "undefined") {
    listenersAttached = true;
    window.addEventListener("error", (event) => {
      captureFrontendException(
        event.error ?? new Error(event.message || "Window error"),
        {
          mechanism: "window.onerror",
        }
      );
    });
    window.addEventListener("unhandledrejection", (event) => {
      const reason =
        event.reason instanceof Error
          ? event.reason
          : new Error(
              typeof event.reason === "string"
                ? event.reason
                : "Unhandled promise rejection"
            );
      captureFrontendException(reason, { mechanism: "unhandledrejection" });
    });
  }

  return true;
}

export function captureFrontendException(
  err: unknown,
  context: { mechanism?: string; componentStack?: string } = {}
): void {
  if (!activeDsn || typeof fetch !== "function") return;
  const errorObj = err instanceof Error ? err : new Error(String(err));
  const eventId = crypto.randomUUID().replace(/-/g, "");
  const header = JSON.stringify({ event_id: eventId, sent_at: new Date().toISOString() });
  const itemHeader = JSON.stringify({ type: "event" });
  const payload = JSON.stringify({
    event_id: eventId,
    platform: "javascript",
    level: "error",
    environment: import.meta.env.MODE,
    message: errorObj.message,
    exception: {
      values: [
        {
          type: errorObj.name || "Error",
          value: errorObj.message,
        },
      ],
    },
    tags: context.mechanism ? { mechanism: context.mechanism } : undefined,
    extra: context.componentStack
      ? { componentStack: context.componentStack }
      : undefined,
  });

  void fetch(activeDsn.envelopeUrl, {
    method: "POST",
    body: `${header}\n${itemHeader}\n${payload}\n`,
    keepalive: true,
  }).catch(() => undefined);
}
