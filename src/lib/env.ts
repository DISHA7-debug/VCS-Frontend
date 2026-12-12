/**
 * Single source of truth for the backend API origin and package publish flags.
 * Never store secrets or server keys in VITE_* environment variables because
 * Vite inlines all VITE_* values into the public client bundle.
 */
export const API_BASE_URL: string = (
  import.meta.env.VITE_API_URL || "http://localhost:3002"
).replace(/\/+$/, "");

export const V1_API_PREFIX = "/api/v1";

// Set to true only after @disha7-debug/reposphere is published to npm.
export const SHOW_PACKAGE_INSTALL_CMD = false;

export const CLI_SOURCE_INSTALL_DOCS_URL =
  "https://github.com/DISHA7-debug/VCS-Backend/blob/main/docs/dev-setup.md";
