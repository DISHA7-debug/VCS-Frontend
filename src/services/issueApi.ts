import { apiClient } from "../lib/apiClient";
import { V1_API_PREFIX } from "../lib/env";
import type { CursorListResponse, IssueCommentDto, SafeIssueDto } from "../types/api";

export interface CreateIssueInput {
  title: string;
  body?: string;
  labels?: string[];
}

export interface UpdateIssueInput {
  title?: string;
  body?: string;
  state?: "open" | "closed";
  labels?: string[];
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

export async function listIssueComments(
  owner: string,
  name: string,
  issueNumber: number
): Promise<CursorListResponse<IssueCommentDto>> {
  const { data } = await apiClient.get<CursorListResponse<IssueCommentDto>>(
    `${issuesBasePath(owner, name)}/${issueNumber}/comments`,
    { params: { limit: 50 } }
  );
  return data;
}

export async function createIssueComment(
  owner: string,
  name: string,
  issueNumber: number,
  body: string
): Promise<IssueCommentDto> {
  const { data } = await apiClient.post<{ comment: IssueCommentDto }>(
    `${issuesBasePath(owner, name)}/${issueNumber}/comments`,
    { body }
  );
  return data.comment;
}

export async function deleteIssueComment(
  owner: string,
  name: string,
  issueNumber: number,
  commentId: string
): Promise<void> {
  await apiClient.delete(
    `${issuesBasePath(owner, name)}/${issueNumber}/comments/${encodeURIComponent(commentId)}`
  );
}
