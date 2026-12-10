import { describe, expect, it } from "vitest";
import { buildLoginRedirectPath, sanitizeNextPath } from "../navigation";

describe("navigation open-redirect guards", () => {
  it("accepts valid same-site relative paths with query strings and fragments", () => {
    expect(sanitizeNextPath("/")).toBe("/");
    expect(sanitizeNextPath("/new")).toBe("/new");
    expect(sanitizeNextPath("/alice/web-app/issues?state=open#top")).toBe(
      "/alice/web-app/issues?state=open#top"
    );
  });

  it("rejects external origins, protocol-relative URLs, backslashes, schemes, and control chars", () => {
    expect(sanitizeNextPath(null)).toBe("/");
    expect(sanitizeNextPath("")).toBe("/");
    expect(sanitizeNextPath("   ")).toBe("/");
    expect(sanitizeNextPath("https://evil.com/phish")).toBe("/");
    expect(sanitizeNextPath("http://localhost:3002/api")).toBe("/");
    expect(sanitizeNextPath("//evil.com/path")).toBe("/");
    expect(sanitizeNextPath("/\\evil.com")).toBe("/");
    expect(sanitizeNextPath("javascript:alert(1)")).toBe("/");
    expect(sanitizeNextPath("/safe\nLocation: evil")).toBe("/");
    expect(sanitizeNextPath("alice/repo")).toBe("/");
  });

  it("builds /login redirects cleanly with encoded ?next=", () => {
    expect(buildLoginRedirectPath("/")).toBe("/login");
    expect(buildLoginRedirectPath("/login")).toBe("/login");
    expect(buildLoginRedirectPath("/alice/repo", "?tab=code")).toBe(
      "/login?next=%2Falice%2Frepo%3Ftab%3Dcode"
    );
  });
});
