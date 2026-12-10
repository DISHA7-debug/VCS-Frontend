export const SESSION_HINT_COOKIE_NAME = "rs_session";

export function hasSessionHintCookie(): boolean {
  if (typeof document === "undefined" || !document.cookie) {
    return false;
  }
  return document.cookie
    .split(";")
    .some((part) => part.trim() === `${SESSION_HINT_COOKIE_NAME}=1`);
}
