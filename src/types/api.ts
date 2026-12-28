export interface SafeUserDto {
  id: string;
  username: string;
  emailVerified: boolean;
  role: "user" | "admin";
  avatarUrl?: string;
  bio?: string;
  counts: {
    followers: number;
    following: number;
    repos: number;
    storageBytes: number;
  };
  storageQuotaBytes?: number;
  createdAt?: string;
}

export interface SafeRepoOwnerDto {
  id: string;
  username: string;
  avatarUrl?: string;
}

export interface SafeRepoDto {
  id: string;
  name: string;
  description: string;
  visibility: "public" | "private";
  defaultBranch: string;
  topics: string[];
  starCount: number;
  openIssueCount: number;
  sizeBytes: number;
  pushedAt: string | null;
  createdAt?: string;
  updatedAt?: string;
  owner: SafeRepoOwnerDto | string;
}

export interface CursorListResponse<T> {
  items: T[];
  nextCursor: string | null;
}

export interface ActivityDayDto {
  date: string;
  count: number;
}

export interface UserActivityDto {
  from: string;
  to: string;
  totalCommits: number;
  items: ActivityDayDto[];
}

export interface RepoBranchDto {
  name: string;
  head: string;
  protected: boolean;
  updatedAt?: string;
}

export interface RepoCommitDto {
  hash: string;
  treeHash: string;
  parents: string[];
  author: {
    name: string;
    email: string;
    timestampSeconds: number;
  };
  message: string;
  committedAt?: string;
}

export interface RepoCommitTreeEntryDto {
  path: string;
  mode: "100644" | "100755";
  blob: string;
  size: number;
}

export interface RepoCommitDetailDto extends RepoCommitDto {
  tree: RepoCommitTreeEntryDto[];
}

export interface CompareDiffLineDto {
  type: "context" | "add" | "del";
  line: string;
}

export interface CompareModifiedFileDto {
  path: string;
  oldBlob: string;
  newBlob: string;
  oldMode: string;
  newMode: string;
  oldSize: number;
  newSize: number;
  binary: boolean;
  truncated: boolean;
  additions: number;
  deletions: number;
  lines: CompareDiffLineDto[];
}

export interface CompareRefsDto {
  baseCommit: {
    hash: string;
    treeHash: string;
    message: string;
    committedAt?: string;
  };
  headCommit: {
    hash: string;
    treeHash: string;
    message: string;
    committedAt?: string;
  };
  added: RepoCommitTreeEntryDto[];
  removed: RepoCommitTreeEntryDto[];
  modified: CompareModifiedFileDto[];
}

export interface TreeListingEntryDto {
  type: "tree" | "blob";
  name: string;
  path: string;
  mode?: "100644" | "100755";
  blob?: string;
  size?: number;
}

export interface TreeReadDto {
  ref: string;
  commitHash: string;
  treeHash: string;
  path: string;
  entries: TreeListingEntryDto[];
}

export interface BlobReadDto {
  ref: string;
  commitHash: string;
  path: string;
  filename: string;
  blob: string;
  size: number;
  mode: "inline" | "presigned";
  binary?: boolean | null;
  content?: string;
  getUrl?: string;
  expiresInSeconds?: number;
}

export interface SafeIssueAuthorDto {
  id: string;
  username: string;
  avatarUrl?: string;
}

export interface SafeIssueDto {
  id: string;
  repo: string;
  number: number;
  title: string;
  body: string;
  state: "open" | "closed";
  author: SafeIssueAuthorDto | string;
  assignees: string[];
  labels: string[];
  closedAt: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type PatScope = "repo:read" | "repo:write" | "user:read";

export interface UpdateMePayload {
  username?: string;
  bio?: string;
  avatarUrl?: string;
}

export interface SessionInfoDto {
  familyId: string;
  ip: string;
  userAgent: string;
  createdAt?: string;
  expiresAt: string;
}

export interface PersonalAccessTokenDto {
  id: string;
  name: string;
  prefix: string;
  scopes: PatScope[];
  expiresAt: string | null;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt?: string;
}

export interface CreatePatPayload {
  name: string;
  scopes: PatScope[];
  expiresInDays?: number;
}

export interface CreatePatResponse {
  token: string;
  personalAccessToken: PersonalAccessTokenDto;
}

export interface RepoStarStateDto {
  starred: boolean;
  starCount: number;
}

export interface UserFollowStateDto {
  following: boolean;
  followersCount: number;
  followingCount: number;
}

export interface RepoCollaboratorDto {
  userId: string;
  username: string;
  role: "read" | "write";
}

export interface SearchResultsDto {
  query: string;
  repos: CursorListResponse<SafeRepoDto>;
  users: CursorListResponse<SafeUserDto>;
}

export interface IssueCommentDto {
  id: string;
  issue: string;
  repo: string;
  author: SafeIssueAuthorDto | string;
  body: string;
  createdAt?: string;
  updatedAt?: string;
}

export type PullRequestState = "open" | "merged" | "closed";

export interface PullRequestDto {
  id: string;
  repo: string;
  number: number;
  title: string;
  body: string;
  state: PullRequestState;
  sourceBranch: string;
  targetBranch: string;
  headHash: string;
  baseHash: string;
  author: SafeIssueAuthorDto | string;
  mergedBy: SafeIssueAuthorDto | string | null;
  mergedAt: string | null;
  closedAt: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface PullRequestDetailDto {
  pullRequest: PullRequestDto;
  fastForwardable: boolean;
}

export type NotificationType =
  | "repo.starred"
  | "user.followed"
  | "issue.commented"
  | "pull_request.opened"
  | "pull_request.merged";

export interface NotificationDto {
  id: string;
  type: NotificationType;
  title: string;
  link: string;
  actor: SafeIssueAuthorDto | string | null;
  readAt: string | null;
  createdAt?: string;
}

export interface NotificationsListResponse {
  items: NotificationDto[];
  nextCursor: string | null;
  unreadCount: number;
}

export function getOwnerUsername(
  owner: SafeRepoOwnerDto | SafeIssueAuthorDto | string
): string {
  if (typeof owner === "object" && owner !== null && "username" in owner) {
    return owner.username;
  }
  return String(owner);
}
