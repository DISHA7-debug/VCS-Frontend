import { apiClient } from "../lib/apiClient";
import { V1_API_PREFIX } from "../lib/env";
import type {
  CursorListResponse,
  PullRequestDetailDto,
  PullRequestDto,
  PullRequestState,
} from "../types/api";

export interface CreatePullRequestInput {
  title: string;
  body?: string;
  sourceBranch: string;
  targetBranch: string;
}

export interface UpdatePullRequestInput {
  title?: string;
  body?: string;
  state?: "open" | "closed";
}

function pullsBasePath(owner: string, name: string): string {
  return `${V1_API_PREFIX}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/pulls`;
}

export async function listPullRequests(
  owner: string,
  name: string,
  params?: { state?: PullRequestState; cursor?: string; limit?: number }
): Promise<CursorListResponse<PullRequestDto>> {
  const { data } = await apiClient.get<CursorListResponse<PullRequestDto>>(
    pullsBasePath(owner, name),
    { params }
  );
  return data;
}

export async function getPullRequest(
  owner: string,
  name: string,
  prNumber: number
): Promise<PullRequestDetailDto> {
  const { data } = await apiClient.get<PullRequestDetailDto>(
    `${pullsBasePath(owner, name)}/${prNumber}`
  );
  return data;
}

export async function createPullRequest(
  owner: string,
  name: string,
  input: CreatePullRequestInput
): Promise<PullRequestDto> {
  const { data } = await apiClient.post<{ pullRequest: PullRequestDto }>(
    pullsBasePath(owner, name),
    input
  );
  return data.pullRequest;
}

export async function updatePullRequest(
  owner: string,
  name: string,
  prNumber: number,
  input: UpdatePullRequestInput
): Promise<PullRequestDto> {
  const { data } = await apiClient.patch<{ pullRequest: PullRequestDto }>(
    `${pullsBasePath(owner, name)}/${prNumber}`,
    input
  );
  return data.pullRequest;
}

export async function mergePullRequest(
  owner: string,
  name: string,
  prNumber: number
): Promise<PullRequestDto> {
  const { data } = await apiClient.post<{ pullRequest: PullRequestDto }>(
    `${pullsBasePath(owner, name)}/${prNumber}/merge`
  );
  return data.pullRequest;
}
