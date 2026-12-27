import { afterEach, describe, expect, it, vi } from "vitest";

describe("env API base resolution", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("forces same-origin proxy on *.vercel.app hosts even if VITE_API_URL is set to an old backend", async () => {
    vi.stubEnv("VITE_API_URL", "https://stale-backend.example.com");
    vi.stubGlobal("window", {
      location: {
        hostname: "vcs-frontend-five.vercel.app",
        origin: "https://vcs-frontend-five.vercel.app",
      },
    });

    const mod = await import("../env");
    expect(mod.API_BASE_URL).toBe("");
    expect(mod.getCliRemoteBaseUrl()).toBe("https://vcs-frontend-five.vercel.app");
  });

  it("defaults to localhost:3002 on local hosts when VITE_API_URL is unset", async () => {
    vi.stubEnv("VITE_API_URL", "");
    vi.stubGlobal("window", {
      location: {
        hostname: "localhost",
        origin: "http://localhost:5173",
      },
    });

    const mod = await import("../env");
    expect(mod.API_BASE_URL).toBe("http://localhost:3002");
    expect(mod.getCliRemoteBaseUrl()).toBe("http://localhost:3002");
  });
});
