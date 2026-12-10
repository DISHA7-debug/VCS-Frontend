import { apiClient } from "../lib/apiClient";
import { V1_API_PREFIX } from "../lib/env";
import type { CursorListResponse, SafeIssueDto } from "../types/api";

export interface CreateIssueInput {
  title: string;
  body?: string;
  labels?: string[];
}

export interface UpdateIssueInput {
  title?: string;
  body?: string;
  state?: "open" | "closed";
}

function issuesBasePath(owner: string, name: string): string {
  return `${V1_API_PREFIX}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/issues`;
}

export async function listRepoIssues(
  owner: string,
  name: string,
  params?: { state?: "open" | "closed"; cursor?: string; limit?: number }
): Promise<CursorListResponse<SafeIssueDto>> {
  const { data } = await apiClient.get<CursorListResponse<SafeIssueDto>>(
    issuesBasePath(owner, name),
    { params }
  );
  return data;
}

export async function createRepoIssue(
  owner: string,
  name: string,
  input: CreateIssueInput
): Promise<SafeIssueDto> {
  const { data } = await apiClient.post<{ issue: SafeIssueDto }>(
    issuesBasePath(owner, name),
    input
  );
  return data.issue;
}

export async function updateRepoIssue(
  owner: string,
  name: string,
  issueNumber: number,
  input: UpdateIssueInput
): Promise<SafeIssueDto> {
  const { data } = await apiClient.patch<{ issue: SafeIssueDto }>(
    `${issuesBasePath(owner, name)}/${issueNumber}`,
    input
  );
  return data.issue;
}

export async function deleteRepoIssue(
  owner: string,
  name: string,
  issueNumber: number
): Promise<void> {
  await apiClient.delete(`${issuesBasePath(owner, name)}/${issueNumber}`);
}
