import { apiClient } from "../lib/apiClient";
import { V1_API_PREFIX } from "../lib/env";
import type { AuthUser } from "./authApi";
import type {
  CreatePatPayload,
  CreatePatResponse,
  CursorListResponse,
  PersonalAccessTokenDto,
  SafeRepoDto,
  SafeUserDto,
  SessionInfoDto,
  UpdateMePayload,
  UserActivityDto,
  UserFollowStateDto,
} from "../types/api";

export async function getPublicUser(username: string): Promise<SafeUserDto> {
  const { data } = await apiClient.get<{ user: SafeUserDto }>(
    `${V1_API_PREFIX}/users/${encodeURIComponent(username)}`
  );
  return data.user;
}

export async function listUserRepos(
  username: string,
  params?: { cursor?: string; limit?: number }
): Promise<CursorListResponse<SafeRepoDto>> {
  const { data } = await apiClient.get<CursorListResponse<SafeRepoDto>>(
    `${V1_API_PREFIX}/users/${encodeURIComponent(username)}/repos`,
    { params }
  );
  return data;
}

export async function getUserActivity(
  username: string,
  params?: { from?: string; to?: string }
): Promise<UserActivityDto> {
  const { data } = await apiClient.get<UserActivityDto>(
    `${V1_API_PREFIX}/users/${encodeURIComponent(username)}/activity`,
    { params }
  );
  return data;
}

export async function getMeProfile(): Promise<AuthUser> {
  const { data } = await apiClient.get<{ user: AuthUser }>(`${V1_API_PREFIX}/me`);
  return data.user;
}

export async function updateMeProfile(payload: UpdateMePayload): Promise<AuthUser> {
  const { data } = await apiClient.patch<{ user: AuthUser }>(
    `${V1_API_PREFIX}/me`,
    payload
  );
  return data.user;
}

export async function listSessions(): Promise<SessionInfoDto[]> {
  const { data } = await apiClient.get<{ sessions: SessionInfoDto[] }>(
    `${V1_API_PREFIX}/me/sessions`
  );
  return data.sessions;
}

export async function revokeSession(familyId: string): Promise<void> {
  await apiClient.delete(`${V1_API_PREFIX}/me/sessions/${encodeURIComponent(familyId)}`);
}

export async function listPersonalAccessTokens(): Promise<PersonalAccessTokenDto[]> {
  const { data } = await apiClient.get<{ tokens: PersonalAccessTokenDto[] }>(
    `${V1_API_PREFIX}/me/tokens`
  );
  return data.tokens;
}

export async function createPersonalAccessToken(
  payload: CreatePatPayload
): Promise<CreatePatResponse> {
  const { data } = await apiClient.post<CreatePatResponse>(
    `${V1_API_PREFIX}/me/tokens`,
    payload
  );
  return data;
}

export async function revokePersonalAccessToken(id: string): Promise<void> {
  await apiClient.delete(`${V1_API_PREFIX}/me/tokens/${encodeURIComponent(id)}`);
}

export async function getUserFollow(username: string): Promise<UserFollowStateDto> {
  const { data } = await apiClient.get<UserFollowStateDto>(
    `${V1_API_PREFIX}/users/${encodeURIComponent(username)}/follow`
  );
  return data;
}

export async function followUser(
  username: string
): Promise<{ following: boolean; followersCount: number }> {
  const { data } = await apiClient.put<{ following: boolean; followersCount: number }>(
    `${V1_API_PREFIX}/users/${encodeURIComponent(username)}/follow`
  );
  return data;
}

export async function unfollowUser(
  username: string
): Promise<{ following: boolean; followersCount: number }> {
  const { data } = await apiClient.delete<{
    following: boolean;
    followersCount: number;
  }>(`${V1_API_PREFIX}/users/${encodeURIComponent(username)}/follow`);
  return data;
}
