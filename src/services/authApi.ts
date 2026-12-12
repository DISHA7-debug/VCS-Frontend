import {
  apiClient,
  clearInMemoryAccessToken,
  refreshSessionFromApi,
  setInMemoryAccessToken,
} from "../lib/apiClient";
import { broadcastAuthLogout } from "../lib/authBroadcast";
import { V1_API_PREFIX } from "../lib/env";

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  emailVerified: boolean;
  role: "user" | "admin";
  avatarUrl?: string;
  bio?: string;
  counts?: {
    followers: number;
    following: number;
    repos: number;
    storageBytes: number;
  };
  storageQuotaBytes?: number;
  createdAt?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

export type RegisterOutcome =
  | {
      neutral: true;
      message: string;
    }
  | {
      neutral: false;
      user: AuthUser;
      accessToken: string;
    };

export async function loginWithApi(
  payload: LoginPayload
): Promise<{ user: AuthUser; accessToken: string }> {
  const res = await apiClient.post<{ accessToken: string; user: AuthUser }>(
    `${V1_API_PREFIX}/auth/login`,
    payload
  );
  setInMemoryAccessToken(res.data.accessToken);
  return { user: res.data.user, accessToken: res.data.accessToken };
}

export async function registerWithApi(
  payload: RegisterPayload
): Promise<RegisterOutcome> {
  const res = await apiClient.post<{
    accessToken?: string;
    user?: AuthUser;
    message?: string;
  }>(`${V1_API_PREFIX}/auth/register`, payload);

  if (res.status === 202 || !res.data.accessToken || !res.data.user) {
    return {
      neutral: true,
      message:
        res.data?.message || "Check your email for a confirmation or verification link.",
    };
  }

  setInMemoryAccessToken(res.data.accessToken);
  return {
    neutral: false,
    user: res.data.user,
    accessToken: res.data.accessToken,
  };
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const res = await apiClient.get<{ user: AuthUser }>(`${V1_API_PREFIX}/me`);
  return res.data.user;
}

export async function restoreAuthSession(): Promise<AuthUser | null> {
  const refreshed = await refreshSessionFromApi<AuthUser>();
  if (!refreshed?.accessToken) {
    return null;
  }
  if (refreshed.user) {
    return refreshed.user;
  }
  try {
    return await fetchCurrentUser();
  } catch {
    clearInMemoryAccessToken();
    return null;
  }
}

export async function logoutFromApi(): Promise<void> {
  try {
    await apiClient.post(`${V1_API_PREFIX}/auth/logout`);
  } finally {
    clearInMemoryAccessToken();
    broadcastAuthLogout();
  }
}

export async function logoutAllFromApi(): Promise<void> {
  try {
    await apiClient.post(`${V1_API_PREFIX}/auth/logout-all`);
  } finally {
    clearInMemoryAccessToken();
    broadcastAuthLogout();
  }
}

export async function verifyEmailWithApi(token: string): Promise<void> {
  await apiClient.post(`${V1_API_PREFIX}/auth/verify-email`, { token });
}

export async function resendVerificationWithApi(email?: string): Promise<string> {
  const res = await apiClient.post<{ message: string }>(
    `${V1_API_PREFIX}/auth/resend-verification`,
    email ? { email } : {}
  );
  return (
    res.data?.message ||
    "If the account exists and is unverified, a verification email has been sent."
  );
}

export async function forgotPasswordWithApi(email: string): Promise<string> {
  const res = await apiClient.post<{ message: string }>(
    `${V1_API_PREFIX}/auth/forgot-password`,
    { email }
  );
  return (
    res.data?.message ||
    "If an account exists for that email, a password reset link has been sent."
  );
}

export async function resetPasswordWithApi(params: {
  token: string;
  password: string;
}): Promise<void> {
  await apiClient.post(`${V1_API_PREFIX}/auth/reset-password`, params);
  clearInMemoryAccessToken();
}
