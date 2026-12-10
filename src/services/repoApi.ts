import { apiClient } from "../lib/apiClient";
import { V1_API_PREFIX } from "../lib/env";
import type { CursorListResponse, SafeRepoDto } from "../types/api";

export interface CreateRepoInput {
  name: string;
  description?: string;
  visibility: "public" | "private";
  defaultBranch?: string;
}

export async function listPublicRepos(params?: {
  cursor?: string;
  limit?: number;
  q?: string;
}): Promise<CursorListResponse<SafeRepoDto>> {
  const { data } = await apiClient.get<CursorListResponse<SafeRepoDto>>(
    `${V1_API_PREFIX}/repos`,
    { params }
  );
  return data;
}

export async function createRepo(input: CreateRepoInput): Promise<SafeRepoDto> {
  const { data } = await apiClient.post<{ repository: SafeRepoDto }>(
    `${V1_API_PREFIX}/repos`,
    input
  );
  return data.repository;
}

export async function getRepo(owner: string, name: string): Promise<SafeRepoDto> {
  const { data } = await apiClient.get<{ repository: SafeRepoDto }>(
    `${V1_API_PREFIX}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`
  );
  return data.repository;
}
