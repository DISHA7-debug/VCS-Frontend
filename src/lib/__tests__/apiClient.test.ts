import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { AxiosError, AxiosHeaders } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearInMemoryAccessToken,
  createApiClient,
  getInMemoryAccessToken,
  setInMemoryAccessToken,
} from "../apiClient";

function makeResponse(
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown
): AxiosResponse {
  return {
    data,
    status,
    statusText: String(status),
    headers: {},
    config,
  };
}

function makeHttpError(
  config: InternalAxiosRequestConfig,
  status: number,
  code: string,
  message: string
): AxiosError {
  const response = makeResponse(
    { ...config, headers: new AxiosHeaders(config.headers) },
    status,
    { error: { code, message } }
  );
  return new AxiosError(message, "ERR_BAD_REQUEST", config, undefined, response);
}

describe("apiClient in-memory tokens, single-flight refresh, Web Locks, and REFRESH_RACE retry", () => {
  beforeEach(() => {
    clearInMemoryAccessToken();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("never stores access tokens in localStorage/sessionStorage and injects Authorization via interceptor only", async () => {
    let seenAuthHeader: string | undefined;
    const adapter: AxiosAdapter = async (config) => {
      seenAuthHeader = String(config.headers?.Authorization ?? "");
      return makeResponse(config, 200, { ok: true });
    };

    setInMemoryAccessToken("fake-test-token-one");
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);

    const { client } = createApiClient({ adapter });
    const res = await client.get("/api/v1/me");

    expect(res.data).toEqual({ ok: true });
    expect(seenAuthHeader).toBe("Bearer fake-test-token-one");
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it("coalesces concurrent 401 and direct refresh callers into a single /api/v1/auth/refresh call using navigator.locks when available", async () => {
    setInMemoryAccessToken("fake-expired-token");

    const lockCalls: string[] = [];
    const originalLocks = navigator.locks;
    Object.defineProperty(navigator, "locks", {
      configurable: true,
      value: {
        request: async <T>(name: string, cb: () => Promise<T>): Promise<T> => {
          lockCalls.push(name);
          return cb();
        },
      },
    });

    try {
      let refreshCount = 0;
      const retriedAuthHeaders: string[] = [];

      const adapter: AxiosAdapter = async (config) => {
        if (config.url?.includes("/api/v1/auth/refresh")) {
          refreshCount += 1;
          await new Promise((r) => setTimeout(r, 15));
          return makeResponse(config, 200, {
            accessToken: "fake-rotated-token-two",
          });
        }

        const authHeader = String(config.headers?.Authorization ?? "");
        if (authHeader !== "Bearer fake-rotated-token-two") {
          throw makeHttpError(config, 401, "UNAUTHORIZED", "Expired");
        }

        retriedAuthHeaders.push(authHeader);
        return makeResponse(config, 200, { url: config.url, ok: true });
      };

      const { client, refreshAccessToken } = createApiClient({ adapter });

      const [r1, r2, directTok] = await Promise.all([
        client.get("/api/v1/me"),
        client.get("/api/v1/repos"),
        refreshAccessToken(),
      ]);

      expect(refreshCount).toBe(1);
      expect(lockCalls).toEqual(["reposphere-auth-refresh"]);
      expect(directTok).toBe("fake-rotated-token-two");
      expect(getInMemoryAccessToken()).toBe("fake-rotated-token-two");
      expect(retriedAuthHeaders).toEqual([
        "Bearer fake-rotated-token-two",
        "Bearer fake-rotated-token-two",
      ]);
      expect(r1.data.ok && r2.data.ok).toBe(true);
    } finally {
      Object.defineProperty(navigator, "locks", {
        configurable: true,
        value: originalLocks,
      });
    }
  });

  it("handles 409 REFRESH_RACE by waiting briefly and retrying /api/v1/auth/refresh once cleanly", async () => {
    setInMemoryAccessToken("fake-stale-token");
    let refreshAttempt = 0;

    const adapter: AxiosAdapter = async (config) => {
      if (config.url?.includes("/api/v1/auth/refresh")) {
        refreshAttempt += 1;
        if (refreshAttempt === 1) {
          throw makeHttpError(
            config,
            409,
            "REFRESH_RACE",
            "Rotated concurrently by another tab"
          );
        }
        return makeResponse(config, 200, {
          accessToken: "fake-recovered-token-after-race",
        });
      }

      if (
        String(config.headers?.Authorization ?? "") !==
        "Bearer fake-recovered-token-after-race"
      ) {
        throw makeHttpError(config, 401, "UNAUTHORIZED", "Expired");
      }

      return makeResponse(config, 200, { recovered: true });
    };

    const { client } = createApiClient({
      adapter,
      raceRetryDelayMs: 10,
    });

    const res = await client.get("/api/v1/me");
    expect(refreshAttempt).toBe(2);
    expect(res.data).toEqual({ recovered: true });
    expect(getInMemoryAccessToken()).toBe("fake-recovered-token-after-race");
  });

  it("clears memory token and notifies onAuthFailure when refresh returns 401", async () => {
    setInMemoryAccessToken("fake-stale-token");
    const onAuthFailure = vi.fn();

    const adapter: AxiosAdapter = async (config) => {
      if (config.url?.includes("/api/v1/auth/refresh")) {
        throw makeHttpError(config, 401, "INVALID_REFRESH_TOKEN", "Expired");
      }
      throw makeHttpError(config, 401, "UNAUTHORIZED", "Expired");
    };

    const { client } = createApiClient({ adapter, onAuthFailure });

    await expect(client.get("/api/v1/me")).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHORIZED",
    });

    expect(getInMemoryAccessToken()).toBeNull();
    expect(onAuthFailure).toHaveBeenCalledTimes(1);
  });
});
