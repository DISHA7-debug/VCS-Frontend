import { apiClient } from "../lib/apiClient";
import { V1_API_PREFIX } from "../lib/env";
import type {
  CursorListResponse,
  SafeRepoDto,
  SafeUserDto,
  UserActivityDto,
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
