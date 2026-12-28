import { apiClient } from "../lib/apiClient";
import { V1_API_PREFIX } from "../lib/env";
import type {
  BlobReadDto,
  CompareRefsDto,
  CursorListResponse,
  RepoBranchDto,
  RepoCollaboratorDto,
  RepoCommitDetailDto,
  RepoCommitDto,
  RepoStarStateDto,
  SafeRepoDto,
  TreeReadDto,
} from "../types/api";

export interface CreateRepoInput {
  name: string;
  description?: string;
  visibility: "public" | "private";
  defaultBranch?: string;
}

export interface UpdateRepoInput {
  description?: string;
  visibility?: "public" | "private";
  defaultBranch?: string;
}

function repoBasePath(owner: string, name: string): string {
  return `${V1_API_PREFIX}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
}

function encodePathSegments(filePath: string): string {
  return filePath.split("/").filter(Boolean).map(encodeURIComponent).join("/");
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
    repoBasePath(owner, name)
  );
  return data.repository;
}

export async function updateRepo(
  owner: string,
  name: string,
  input: UpdateRepoInput
): Promise<SafeRepoDto> {
  const { data } = await apiClient.patch<{ repository: SafeRepoDto }>(
    repoBasePath(owner, name),
    input
  );
  return data.repository;
}

export async function deleteRepo(owner: string, name: string): Promise<void> {
  await apiClient.delete(repoBasePath(owner, name));
}

export async function listRepoBranches(
  owner: string,
  name: string
): Promise<{ items: RepoBranchDto[] }> {
  const { data } = await apiClient.get<{ items: RepoBranchDto[] }>(
    `${repoBasePath(owner, name)}/branches`
  );
  return data;
}

export async function listRepoCommits(
  owner: string,
  name: string,
  params?: { branch?: string; cursor?: string; limit?: number }
): Promise<{ branch: string; items: RepoCommitDto[]; nextCursor: string | null }> {
  const { data } = await apiClient.get<{
    branch: string;
    items: RepoCommitDto[];
    nextCursor: string | null;
  }>(`${repoBasePath(owner, name)}/commits`, { params });
  return data;
}

export async function readRepoTree(
  owner: string,
  name: string,
  ref: string,
  subPath?: string
): Promise<TreeReadDto> {
  const encodedSub = subPath ? encodePathSegments(subPath) : "";
  const suffix = encodedSub ? `/${encodedSub}` : "";
  const { data } = await apiClient.get<TreeReadDto>(
    `${repoBasePath(owner, name)}/tree/${encodeURIComponent(ref)}${suffix}`
  );
  return data;
}

export async function readRepoBlob(
  owner: string,
  name: string,
  ref: string,
  filePath: string
): Promise<BlobReadDto> {
  const encodedFile = encodePathSegments(filePath);
  const { data } = await apiClient.get<BlobReadDto>(
    `${repoBasePath(owner, name)}/blob/${encodeURIComponent(ref)}/${encodedFile}`
  );
  return data;
}

export async function getRepoCommitDetail(
  owner: string,
  name: string,
  hash: string
): Promise<RepoCommitDetailDto> {
  const { data } = await apiClient.get<{ commit: RepoCommitDetailDto }>(
    `${repoBasePath(owner, name)}/commits/${encodeURIComponent(hash)}`
  );
  return data.commit;
}

export async function compareRepoRefs(
  owner: string,
  name: string,
  range: string
): Promise<CompareRefsDto> {
  const { data } = await apiClient.get<CompareRefsDto>(
    `${repoBasePath(owner, name)}/compare/${encodeURIComponent(range)}`
  );
  return data;
}

export async function getRepoStar(
  owner: string,
  name: string
): Promise<RepoStarStateDto> {
  const { data } = await apiClient.get<RepoStarStateDto>(
    `${repoBasePath(owner, name)}/star`
  );
  return data;
}

export async function starRepo(owner: string, name: string): Promise<RepoStarStateDto> {
  const { data } = await apiClient.put<RepoStarStateDto>(
    `${repoBasePath(owner, name)}/star`
  );
  return data;
}

export async function unstarRepo(owner: string, name: string): Promise<RepoStarStateDto> {
  const { data } = await apiClient.delete<RepoStarStateDto>(
    `${repoBasePath(owner, name)}/star`
  );
  return data;
}

export async function listRepoCollaborators(
  owner: string,
  name: string
): Promise<RepoCollaboratorDto[]> {
  const { data } = await apiClient.get<{ collaborators: RepoCollaboratorDto[] }>(
    `${repoBasePath(owner, name)}/collaborators`
  );
  return data.collaborators;
}

export async function upsertRepoCollaborator(
  owner: string,
  name: string,
  username: string,
  role: "read" | "write"
): Promise<RepoCollaboratorDto[]> {
  const { data } = await apiClient.put<{ collaborators: RepoCollaboratorDto[] }>(
    `${repoBasePath(owner, name)}/collaborators/${encodeURIComponent(username)}`,
    { role }
  );
  return data.collaborators;
}

export async function removeRepoCollaborator(
  owner: string,
  name: string,
  username: string
): Promise<void> {
  await apiClient.delete(
    `${repoBasePath(owner, name)}/collaborators/${encodeURIComponent(username)}`
  );
}
