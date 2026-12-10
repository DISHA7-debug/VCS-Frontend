import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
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

function make401Error(config: InternalAxiosRequestConfig): AxiosError {
  const response = makeResponse(config, 401, {
    error: { code: "UNAUTHORIZED", message: "Expired access token" },
  });
  return new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config, undefined, response);
}

describe("apiClient in-memory tokens & single-flight refresh interceptor", () => {
  beforeEach(() => {
    clearInMemoryAccessToken();
    localStorage.clear();
    sessionStorage.clear();
  });

  it("never stores access tokens in localStorage/sessionStorage and injects Authorization via interceptor only", async () => {
    let seenAuthHeader: string | undefined;
    const adapter: AxiosAdapter = async (config) => {
      seenAuthHeader = String(config.headers?.Authorization ?? "");
      return makeResponse(config, 200, { ok: true });
    };

    setInMemoryAccessToken("mem_tok_1");
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);

    const { client } = createApiClient({ adapter });
    const res = await client.get("/api/v1/me");

    expect(res.data).toEqual({ ok: true });
    expect(seenAuthHeader).toBe("Bearer mem_tok_1");
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it("coalesces concurrent 401 responses into a single /api/v1/auth/refresh call and retries all callers", async () => {
    setInMemoryAccessToken("expired_tok");

    let refreshCount = 0;
    const retriedAuthHeaders: string[] = [];

    const adapter: AxiosAdapter = async (config) => {
      if (config.url?.includes("/api/v1/auth/refresh")) {
        refreshCount += 1;
        await new Promise((r) => setTimeout(r, 15));
        return makeResponse(config, 200, { accessToken: "rotated_tok_2" });
      }

      const authHeader = String(config.headers?.Authorization ?? "");
      if (authHeader !== "Bearer rotated_tok_2") {
        throw make401Error(config);
      }

      retriedAuthHeaders.push(authHeader);
      return makeResponse(config, 200, { url: config.url, ok: true });
    };

    const { client } = createApiClient({ adapter });

    const [r1, r2, r3] = await Promise.all([
      client.get("/api/v1/me"),
      client.get("/api/v1/repos"),
      client.get("/api/v1/users/alice/repos"),
    ]);

    expect(refreshCount).toBe(1);
    expect(getInMemoryAccessToken()).toBe("rotated_tok_2");
    expect(retriedAuthHeaders).toEqual([
      "Bearer rotated_tok_2",
      "Bearer rotated_tok_2",
      "Bearer rotated_tok_2",
    ]);
    expect(r1.data.ok && r2.data.ok && r3.data.ok).toBe(true);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it("clears memory token and notifies onAuthFailure when refresh returns 401", async () => {
    setInMemoryAccessToken("stale_tok");
    const onAuthFailure = vi.fn();

    const adapter: AxiosAdapter = async (config) => {
      if (config.url?.includes("/api/v1/auth/refresh")) {
        throw new AxiosError(
          "Refresh expired",
          "ERR_BAD_REQUEST",
          config,
          undefined,
          makeResponse({ ...config, headers: new AxiosHeaders(config.headers) }, 401, {
            error: { code: "INVALID_REFRESH_TOKEN", message: "Expired" },
          })
        );
      }
      throw make401Error(config);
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
