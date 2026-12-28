import React, { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AppShell } from "../components/AppShell";
import {
  Badge,
  Button,
  Card,
  Input,
  Select,
  Textarea,
} from "../components/ui/Primitives";
import { EmptyState, ErrorState, SkeletonList } from "../components/ui/StateViews";
import {
  useCreateIssueCommentMutation,
  useCreateIssueMutation,
  useDeleteIssueCommentMutation,
  useDeleteIssueMutation,
  useIssueCommentsQuery,
  useRepoIssuesQuery,
  useUpdateIssueMutation,
} from "../hooks/queries/useIssueQueries";
import { useRepoDetailQuery } from "../hooks/queries/useRepoQueries";
import { useUserReposQuery } from "../hooks/queries/useUserQueries";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { toApiClientError } from "../lib/apiClient";
import { formatRelativeTime } from "../lib/format";
import { usePageMeta } from "../lib/pageMeta";
import { getOwnerUsername } from "../types/api";

const IssueCommentsThread: React.FC<{
  owner: string;
  repoName: string;
  issueNumber: number;
  repoOwnerId?: string;
}> = ({ owner, repoName, issueNumber, repoOwnerId }) => {
  const { user } = useAuth();
  const toast = useToast();
  const [commentBody, setCommentBody] = useState("");
  const commentsQuery = useIssueCommentsQuery(owner, repoName, issueNumber);
  const createComment = useCreateIssueCommentMutation(owner, repoName, issueNumber);
  const deleteComment = useDeleteIssueCommentMutation(owner, repoName, issueNumber);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) {
      toast.error("Comment cannot be empty.");
      return;
    }
    try {
      await createComment.mutateAsync(commentBody.trim());
      setCommentBody("");
      toast.success("Comment posted.");
    } catch (err) {
      toast.error(toApiClientError(err).message);
    }
  };

  return (
    <div
      style={{
        marginTop: 12,
        paddingTop: 12,
        borderTop: "1px solid var(--rs-border)",
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      {commentsQuery.isPending ? (
        <SkeletonList rows={2} label="Loading comments" />
      ) : commentsQuery.isError ? (
        <ErrorState
          title="Unable to load comments"
          message={toApiClientError(commentsQuery.error).message}
          onRetry={() => void commentsQuery.refetch()}
        />
      ) : (commentsQuery.data?.items ?? []).length === 0 ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--rs-text-muted)" }}>
          No comments yet.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {(commentsQuery.data?.items ?? []).map((c) => {
            const cAuthorId = typeof c.author === "object" ? c.author.id : c.author;
            const cAuthorName =
              typeof c.author === "object" ? c.author.username : c.author;
            const canDeleteComment = Boolean(
              user?.id && (user.id === cAuthorId || user.id === repoOwnerId)
            );
            return (
              <div
                key={c.id}
                className="rs-card-elevated"
                style={{
                  padding: "8px 12px",
                  borderRadius: "var(--rs-radius-md)",
                  border: "1px solid var(--rs-border)",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 10,
                  alignItems: "flex-start",
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontSize: 12,
                      color: "var(--rs-text-muted)",
                      marginBottom: 4,
                    }}
                  >
                    <strong>@{cAuthorName}</strong>
                    {c.createdAt ? ` · ${formatRelativeTime(c.createdAt)}` : ""}
                  </div>
                  <p style={{ margin: 0, fontSize: 14, whiteSpace: "pre-wrap" }}>
                    {c.body}
                  </p>
                </div>
                {canDeleteComment ? (
                  <Button
                    size="sm"
                    variant="danger"
                    loading={deleteComment.isPending}
                    onClick={() =>
                      void deleteComment
                        .mutateAsync(c.id)
                        .then(() => toast.success("Comment deleted."))
                        .catch((err) => toast.error(toApiClientError(err).message))
                    }
                  >
                    Delete
                  </Button>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {user ? (
        <form
          onSubmit={handleSubmit}
          style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "flex-end" }}
        >
          <div style={{ flex: "1 1 240px" }}>
            <Input
              id={`comment-input-${issueNumber}`}
              label="Add a comment"
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              placeholder="Write a comment..."
            />
          </div>
          <Button
            type="submit"
            size="sm"
            variant="primary"
            loading={createComment.isPending}
          >
            Comment
          </Button>
        </form>
      ) : null}
    </div>
  );
};

const IssuesPage: React.FC = () => {
  const { owner: paramOwner, name: paramName } = useParams<{
    owner?: string;
    name?: string;
  }>();
  const { user } = useAuth();
  const toast = useToast();

  const isRepoScoped = Boolean(paramOwner && paramName);
  const userReposQuery = useUserReposQuery(isRepoScoped ? undefined : user?.username);
  const userRepos = useMemo(
    () => userReposQuery.data?.items ?? [],
    [userReposQuery.data]
  );

  const [selectedRepoKey, setSelectedRepoKey] = useState<string>("");
  const activeRepoTarget = useMemo(() => {
    if (paramOwner && paramName) {
      return { owner: paramOwner, name: paramName };
    }
    if (selectedRepoKey.includes("/")) {
      const [o, n] = selectedRepoKey.split("/");
      if (o && n) return { owner: o, name: n };
    }
    const first = userRepos[0];
    if (!first) return null;
    return { owner: getOwnerUsername(first.owner), name: first.name };
  }, [paramName, paramOwner, selectedRepoKey, userRepos]);

  const owner = activeRepoTarget?.owner ?? "";
  const repoName = activeRepoTarget?.name ?? "";

  usePageMeta({
    title:
      owner && repoName
        ? `Issues · ${owner}/${repoName} — RepoSphere`
        : "Issues — RepoSphere",
    description: "Track, filter, open, close, and manage repository issues.",
  });

  const [stateFilter, setStateFilter] = useState<"all" | "open" | "closed">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [labelsInput, setLabelsInput] = useState("");
  const [expandedIssueNumber, setExpandedIssueNumber] = useState<number | null>(null);

  const repoDetailQuery = useRepoDetailQuery(owner, repoName);
  const issuesQuery = useRepoIssuesQuery(
    owner,
    repoName,
    stateFilter === "all" ? undefined : stateFilter
  );
  const createMutation = useCreateIssueMutation(owner, repoName);
  const updateMutation = useUpdateIssueMutation(owner, repoName);
  const deleteMutation = useDeleteIssueMutation(owner, repoName);

  const filteredIssues = useMemo(() => {
    const items = issuesQuery.data?.items ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (issue) =>
        issue.title.toLowerCase().includes(q) || issue.body.toLowerCase().includes(q)
    );
  }, [issuesQuery.data, searchQuery]);

  const issuesApiErr = issuesQuery.isError ? toApiClientError(issuesQuery.error) : null;
  const isNotFound = Boolean(
    issuesApiErr && (issuesApiErr.status === 404 || issuesApiErr.code === "NOT_FOUND")
  );
  const repoOwnerId =
    typeof repoDetailQuery.data?.owner === "string"
      ? repoDetailQuery.data.owner
      : repoDetailQuery.data?.owner?.id;

  const handleCreateIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!owner || !repoName) {
      toast.error("Select a repository first.");
      return;
    }
    if (!title.trim()) {
      toast.error("Issue title is required.");
      return;
    }

    try {
      const parsedLabels = labelsInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      await createMutation.mutateAsync({
        title: title.trim(),
        ...(body.trim() ? { body: body.trim() } : {}),
        ...(parsedLabels.length > 0 ? { labels: parsedLabels } : {}),
      });
      toast.success("Issue created.");
      setTitle("");
      setBody("");
      setLabelsInput("");
      setShowCreateForm(false);
    } catch (err) {
      toast.error(toApiClientError(err).message);
    }
  };

  const handleToggleState = async (issueNumber: number, nextState: "open" | "closed") => {
    try {
      await updateMutation.mutateAsync({ issueNumber, input: { state: nextState } });
      toast.success(
        `Issue #${issueNumber} ${nextState === "closed" ? "closed" : "reopened"}.`
      );
    } catch (err) {
      toast.error(toApiClientError(err).message);
    }
  };

  const handleDeleteIssue = async (issueNumber: number) => {
    try {
      await deleteMutation.mutateAsync(issueNumber);
      toast.success(`Issue #${issueNumber} deleted.`);
    } catch (err) {
      toast.error(toApiClientError(err).message);
    }
  };

  return (
    <AppShell>
      <main
        className="rs-page"
        style={{ display: "flex", flexDirection: "column", gap: 18 }}
      >
        <Card>
          <div className="rs-page-header-row">
            <div>
              <div className="rs-mono-label" style={{ marginBottom: 4 }}>
                Issue tracker
              </div>
              <h1 style={{ margin: 0, fontSize: 22 }}>
                {owner && repoName ? (
                  <>
                    Issues ·{" "}
                    <Link to={`/${owner}/${repoName}`}>
                      {owner}/{repoName}
                    </Link>
                  </>
                ) : (
                  "Issues"
                )}
              </h1>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {owner && repoName ? (
                <Link to={`/${owner}/${repoName}`} className="rs-btn rs-btn-sm">
                  Back to repository
                </Link>
              ) : null}
              <Button
                variant="primary"
                size="sm"
                onClick={() => setShowCreateForm((v) => !v)}
              >
                {showCreateForm ? "Cancel" : "New issue"}
              </Button>
            </div>
          </div>

          {!isRepoScoped ? (
            <div style={{ marginTop: 14, maxWidth: 360 }}>
              {userReposQuery.isPending ? (
                <SkeletonList rows={1} label="Loading your repositories" />
              ) : userRepos.length === 0 ? (
                <p style={{ margin: 0, color: "var(--rs-text-muted)", fontSize: 14 }}>
                  Create a repository first before opening issues.
                </p>
              ) : (
                <Select
                  id="issues-repo-select"
                  label="Repository"
                  value={`${owner}/${repoName}`}
                  onChange={(e) => setSelectedRepoKey(e.target.value)}
                >
                  {userRepos.map((repo) => {
                    const rOwner = getOwnerUsername(repo.owner);
                    const key = `${rOwner}/${repo.name}`;
                    return (
                      <option key={repo.id} value={key}>
                        {key}
                      </option>
                    );
                  })}
                </Select>
              )}
            </div>
          ) : null}

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              alignItems: "center",
              marginTop: 16,
            }}
          >
            <div
              className="rs-segmented"
              role="group"
              aria-label="Filter issues by state"
            >
              {(["all", "open", "closed"] as const).map((stateVal) => (
                <button
                  key={stateVal}
                  type="button"
                  className={`rs-seg-btn ${stateFilter === stateVal ? "rs-seg-btn-active" : ""}`}
                  onClick={() => setStateFilter(stateVal)}
                >
                  {stateVal === "all" ? "All" : stateVal === "open" ? "Open" : "Closed"}
                </button>
              ))}
            </div>

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search issues..."
              aria-label="Search issues"
              className="rs-control"
              style={{ flex: "1 1 220px" }}
            />
          </div>
        </Card>

        {showCreateForm ? (
          <Card>
            <form
              onSubmit={handleCreateIssue}
              style={{ display: "flex", flexDirection: "column", gap: 14 }}
            >
              <h2 style={{ margin: 0, fontSize: 18 }}>Open a new issue</h2>
              <Input
                id="issue-title"
                label="Title *"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
                placeholder="Short summary of the bug or task"
              />
              <Textarea
                id="issue-body"
                label="Description"
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Describe steps to reproduce or acceptance criteria..."
              />
              <Input
                id="issue-labels"
                label="Labels (comma-separated)"
                value={labelsInput}
                onChange={(e) => setLabelsInput(e.target.value)}
                placeholder="bug, storage"
              />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Button variant="ghost" onClick={() => setShowCreateForm(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={createMutation.isPending}
                >
                  Create issue
                </Button>
              </div>
            </form>
          </Card>
        ) : null}

        {!owner || !repoName ? null : issuesQuery.isPending ? (
          <Card>
            <SkeletonList rows={3} label="Loading issues" />
          </Card>
        ) : isNotFound ? (
          <EmptyState
            illustration="not-found"
            title="Repository not found"
            description="This repository does not exist or is not visible to your account."
          />
        ) : issuesApiErr ? (
          <ErrorState
            title="Unable to load issues"
            message={issuesApiErr.message}
            onRetry={() => void issuesQuery.refetch()}
          />
        ) : filteredIssues.length === 0 ? (
          <EmptyState
            illustration="no-issues"
            title="No issues found"
            description="There are no issues matching the current filter."
          />
        ) : (
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            {filteredIssues.map((issue) => {
              const authorId =
                typeof issue.author === "object" ? issue.author.id : issue.author;
              const authorName =
                typeof issue.author === "object" ? issue.author.username : issue.author;
              const canEdit = Boolean(
                user?.id && (user.id === authorId || user.id === repoOwnerId)
              );

              return (
                <li key={issue.id} className="rs-card">
                  <div className="rs-issue-row">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: 8,
                          marginBottom: 6,
                        }}
                      >
                        <Badge variant={issue.state === "open" ? "success" : "danger"}>
                          {issue.state === "open" ? "Open" : "Closed"}
                        </Badge>
                        <strong style={{ fontSize: 16 }}>
                          #{issue.number} {issue.title}
                        </strong>
                        {issue.labels.map((label) => (
                          <Badge key={label} variant="info">
                            {label}
                          </Badge>
                        ))}
                      </div>
                      {issue.body ? (
                        <p
                          style={{
                            margin: "0 0 8px",
                            color: "var(--rs-text-muted)",
                            whiteSpace: "pre-wrap",
                            fontSize: 14,
                          }}
                        >
                          {issue.body}
                        </p>
                      ) : null}
                      <div style={{ fontSize: 12, color: "var(--rs-text-muted)" }}>
                        Opened by @{authorName}
                        {issue.createdAt
                          ? ` · ${formatRelativeTime(issue.createdAt)}`
                          : ""}
                      </div>
                    </div>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      <Button
                        size="sm"
                        onClick={() =>
                          setExpandedIssueNumber((curr) =>
                            curr === issue.number ? null : issue.number
                          )
                        }
                      >
                        {expandedIssueNumber === issue.number
                          ? "Hide comments"
                          : "Comments"}
                      </Button>
                      {canEdit ? (
                        <Button
                          size="sm"
                          disabled={updateMutation.isPending}
                          onClick={() =>
                            void handleToggleState(
                              issue.number,
                              issue.state === "open" ? "closed" : "open"
                            )
                          }
                        >
                          {issue.state === "open" ? "Close" : "Reopen"}
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={deleteMutation.isPending}
                        onClick={() => void handleDeleteIssue(issue.number)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>

                  {expandedIssueNumber === issue.number ? (
                    <IssueCommentsThread
                      owner={owner}
                      repoName={repoName}
                      issueNumber={issue.number}
                      repoOwnerId={repoOwnerId}
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </AppShell>
  );
};

export default IssuesPage;
