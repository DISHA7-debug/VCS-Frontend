/**
 * Single source of truth for the backend API origin.
 * Never store secrets or server keys in VITE_* environment variables because
 * Vite inlines all VITE_* values into the public client bundle.
 */
export const API_BASE_URL: string = (
  import.meta.env.VITE_API_URL || "http://localhost:3002"
).replace(/\/+$/, "");

export const V1_API_PREFIX = "/api/v1";
