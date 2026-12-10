import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";
import { API_BASE_URL, V1_API_PREFIX } from "./env";

export interface ErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
    requestId?: string;
  };
  message?: string;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly requestId?: string;

  constructor(params: {
    status: number;
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  }) {
    super(params.message);
    this.name = "ApiClientError";
    this.status = params.status;
    this.code = params.code;
    this.details = params.details;
    this.requestId = params.requestId;
  }
}

export function toApiClientError(err: unknown): ApiClientError {
  if (err instanceof ApiClientError) {
    return err;
  }
  if (axios.isAxiosError(err)) {
    const axiosErr = err as AxiosError<ErrorEnvelope>;
    const status = axiosErr.response?.status ?? 0;
    const body = axiosErr.response?.data;
    const code = body?.error?.code || (status === 0 ? "NETWORK_ERROR" : "API_ERROR");
    const message =
      body?.error?.message ||
      body?.message ||
      (status === 0
        ? "Cannot reach the RepoSphere API. Check that the backend server is running."
        : axiosErr.message || "Request failed");
    return new ApiClientError({
      status,
      code,
      message,
      details: body?.error?.details,
      requestId: body?.error?.requestId,
    });
  }
  if (err instanceof Error) {
    return new ApiClientError({
      status: 0,
      code: "UNKNOWN_ERROR",
      message: err.message,
    });
  }
  return new ApiClientError({
    status: 0,
    code: "UNKNOWN_ERROR",
    message: "An unexpected error occurred",
  });
}

// In-memory access token storage (never persisted to localStorage or sessionStorage).
let memoryAccessToken: string | null = null;

export function getInMemoryAccessToken(): string | null {
  return memoryAccessToken;
}

export function setInMemoryAccessToken(token: string | null): void {
  memoryAccessToken = token;
}

export function clearInMemoryAccessToken(): void {
  memoryAccessToken = null;
}

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
  _skipAuthRefresh?: boolean;
};

const AUTH_NO_REFRESH_PATHS = [
  `${V1_API_PREFIX}/auth/login`,
  `${V1_API_PREFIX}/auth/register`,
  `${V1_API_PREFIX}/auth/refresh`,
  `${V1_API_PREFIX}/auth/logout`,
  `${V1_API_PREFIX}/auth/logout-all`,
  `${V1_API_PREFIX}/auth/verify-email`,
  `${V1_API_PREFIX}/auth/forgot-password`,
  `${V1_API_PREFIX}/auth/reset-password`,
];

function shouldSkipRefresh(url: string | undefined): boolean {
  if (!url) return false;
  return AUTH_NO_REFRESH_PATHS.some((path) => url.includes(path));
}

export interface CreateApiClientOptions {
  baseURL?: string;
  onAuthFailure?: () => void;
  getToken?: () => string | null;
  setToken?: (token: string | null) => void;
  adapter?: AxiosRequestConfig["adapter"];
}

export interface ApiClientBundle {
  client: AxiosInstance;
  refreshAccessToken: () => Promise<string | null>;
}

/**
 * Creates an Axios client with:
 * - `withCredentials: true` for the HttpOnly refresh cookie
 * - request interceptor attaching `Authorization: Bearer <token>` from memory
 * - response interceptor coordinating a single-flight `POST /api/v1/auth/refresh` on 401
 */
export function createApiClient(options: CreateApiClientOptions = {}): ApiClientBundle {
  const baseURL = options.baseURL ?? API_BASE_URL;
  const getToken = options.getToken ?? getInMemoryAccessToken;
  const setToken = options.setToken ?? setInMemoryAccessToken;

  const client = axios.create({
    baseURL,
    withCredentials: true,
    adapter: options.adapter,
    headers: {
      "Content-Type": "application/json",
    },
  });

  const refreshClient = axios.create({
    baseURL,
    withCredentials: true,
    adapter: options.adapter,
    headers: {
      "Content-Type": "application/json",
    },
  });

  let inFlightRefresh: Promise<string | null> | null = null;

  const refreshAccessToken = (): Promise<string | null> => {
    if (inFlightRefresh) {
      return inFlightRefresh;
    }

    inFlightRefresh = refreshClient
      .post<{ accessToken?: string }>(`${V1_API_PREFIX}/auth/refresh`)
      .then((res) => {
        const nextToken = res.data?.accessToken ?? null;
        if (!nextToken) {
          setToken(null);
          return null;
        }
        setToken(nextToken);
        return nextToken;
      })
      .catch(() => {
        setToken(null);
        return null;
      })
      .finally(() => {
        inFlightRefresh = null;
      });

    return inFlightRefresh;
  };

  client.interceptors.request.use((config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else if (config.headers.Authorization) {
      delete config.headers.Authorization;
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    async (error: unknown) => {
      if (!axios.isAxiosError(error) || !error.config) {
        return Promise.reject(toApiClientError(error));
      }

      const originalConfig = error.config as RetryableRequestConfig;
      const status = error.response?.status;

      if (
        status !== 401 ||
        originalConfig._retry ||
        originalConfig._skipAuthRefresh ||
        shouldSkipRefresh(originalConfig.url)
      ) {
        return Promise.reject(toApiClientError(error));
      }

      originalConfig._retry = true;
      const refreshedToken = await refreshAccessToken();

      if (!refreshedToken) {
        options.onAuthFailure?.();
        return Promise.reject(toApiClientError(error));
      }

      originalConfig.headers.Authorization = `Bearer ${refreshedToken}`;
      try {
        return await client.request(originalConfig);
      } catch (retryError) {
        return Promise.reject(toApiClientError(retryError));
      }
    }
  );

  return { client, refreshAccessToken };
}

let authFailureHandler: (() => void) | null = null;

export function registerAuthFailureHandler(handler: (() => void) | null): void {
  authFailureHandler = handler;
}

const defaultBundle = createApiClient({
  onAuthFailure: () => {
    authFailureHandler?.();
  },
});

export const apiClient = defaultBundle.client;
export const refreshAccessToken = defaultBundle.refreshAccessToken;
