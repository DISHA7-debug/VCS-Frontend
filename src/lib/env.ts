/**
 * Single source of truth for the backend API origin and package publish flags.
 * Never store secrets or server keys in VITE_* environment variables because
 * Vite inlines all VITE_* values into the public client bundle.
 */
const configuredApiUrl = (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/+$/, "");

function resolveDefaultApiBaseUrl(): string {
  if (typeof window !== "undefined" && window.location.hostname.endsWith(".vercel.app")) {
    // Route Vercel deployments through the same-origin /api/v1 rewrite in vercel.json
    // so stale VITE_API_URL project settings cannot bypass the proxy or trigger CSP blocks.
    return "";
  }
  if (configuredApiUrl) {
    return configuredApiUrl;
  }
  return "http://localhost:3002";
}

export const API_BASE_URL: string = resolveDefaultApiBaseUrl();

const configuredRealtimeUrl = (import.meta.env.VITE_REALTIME_URL ?? "")
  .trim()
  .replace(/\/+$/, "");

// On same-origin Vercel rewrites (where API_BASE_URL is ""), HTTP proxies via vercel.json
// do not upgrade WebSockets; skip Socket.IO unless an explicit VITE_REALTIME_URL is configured.
export const REALTIME_BASE_URL: string = configuredRealtimeUrl || API_BASE_URL;

export function getCliRemoteBaseUrl(): string {
  if (API_BASE_URL) {
    return API_BASE_URL;
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, "");
  }
  return "https://vcs-frontend-five.vercel.app";
}

export const V1_API_PREFIX = "/api/v1";

// Set to true only after @disha7-debug/reposphere is published to npm.
export const SHOW_PACKAGE_INSTALL_CMD = false;

export const CLI_SOURCE_INSTALL_DOCS_URL =
  "https://github.com/DISHA7-debug/VCS-Backend/blob/main/docs/dev-setup.md";
