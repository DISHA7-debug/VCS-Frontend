/**
 * Single source of truth for the backend API origin and package publish flags.
 * Never store secrets or server keys in VITE_* environment variables because
 * Vite inlines all VITE_* values into the public client bundle.
 */
export const API_BASE_URL: string = (
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:3002" : "")
).replace(/\/+$/, "");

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
