import React, { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AppShell } from "../components/AppShell";
import { EmptyState, ErrorState, SkeletonList } from "../components/ui/StateViews";
import {
  useCreateIssueMutation,
  useDeleteIssueMutation,
  useRepoIssuesQuery,
  useUpdateIssueMutation,
} from "../hooks/queries/useIssueQueries";
import { useRepoDetailQuery } from "../hooks/queries/useRepoQueries";
import { useUserReposQuery } from "../hooks/queries/useUserQueries";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { toApiClientError } from "../lib/apiClient";
import { getOwnerUsername } from "../types/api";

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

  const [stateFilter, setStateFilter] = useState<"all" | "open" | "closed">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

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
    repoDetailQuery.data && typeof repoDetailQuery.data.owner === "object"
      ? repoDetailQuery.data.owner.id
      : repoDetailQuery.data?.owner;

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
      await createMutation.mutateAsync({
        title: title.trim(),
        ...(body.trim() ? { body: body.trim() } : {}),
      });
      toast.success("Issue created.");
      setTitle("");
      setBody("");
      setShowCreateForm(false);
    } catch (err) {
      toast.error(toApiClientError(err).message);
    }
  };

  const handleToggleState = async (issueNumber: number, current: "open" | "closed") => {
    try {
      const nextState = current === "open" ? "closed" : "open";
      await updateMutation.mutateAsync({
        issueNumber,
        input: { state: nextState },
      });
      toast.success(`Issue #${issueNumber} ${nextState}.`);
    } catch (err) {
      toast.error(toApiClientError(err).message);
    }
  };

  const handleDeleteIssue = async (issueNumber: number) => {
    try {
      await deleteMutation.mutateAsync(issueNumber);
      toast.success(`Deleted issue #${issueNumber}.`);
    } catch (err) {
      toast.error(toApiClientError(err).message);
    }
  };

  return (
    <AppShell>
      <main className="rs-page" style={{ maxWidth: 960 }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 18,
          }}
        >
          <div>
            <h1 style={{ margin: "0 0 4px", fontSize: 24 }}>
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
            <p style={{ margin: 0, color: "var(--rs-text-muted)", fontSize: 14 }}>
              Track tasks and bug reports per repository.
            </p>
          </div>

          {!isRepoScoped && userRepos.length > 0 ? (
            <label style={{ fontSize: 13, fontWeight: 600 }}>
              Repository:{" "}
              <select
                aria-label="Select repository for issues"
                value={`${owner}/${repoName}`}
                onChange={(e) => setSelectedRepoKey(e.target.value)}
                style={{
                  marginLeft: 6,
                  padding: "7px 10px",
                  borderRadius: 8,
                  border: "1px solid var(--rs-border)",
                  background: "var(--rs-bg-input)",
                  color: "var(--rs-text-primary)",
                }}
              >
                {userRepos.map((repo) => {
                  const repoOwner = getOwnerUsername(repo.owner);
                  const val = `${repoOwner}/${repo.name}`;
                  return (
                    <option key={repo.id} value={val}>
                      {val}
                    </option>
                  );
                })}
              </select>
            </label>
          ) : null}
        </div>

        {!isRepoScoped && userReposQuery.isPending ? (
          <div className="rs-card">
            <SkeletonList rows={3} label="Loading your repositories" />
          </div>
        ) : !owner || !repoName ? (
          <EmptyState
            title="No repositories available"
            description="Create a repository first before opening issues."
            action={
              <Link to="/new" className="rs-btn rs-btn-primary">
                Create repository
              </Link>
            }
          />
        ) : isNotFound ? (
          <EmptyState
            title="Repository not found"
            description="This repository does not exist or is not visible to your account."
            action={
              <Link to="/" className="rs-btn rs-btn-primary">
                Return to dashboard
              </Link>
            }
          />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div
              className="rs-card"
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {(["all", "open", "closed"] as const).map((filterVal) => (
                  <button
                    key={filterVal}
                    type="button"
                    className={`rs-btn ${stateFilter === filterVal ? "rs-btn-primary" : ""}`}
                    onClick={() => setStateFilter(filterVal)}
                  >
                    {filterVal === "all"
                      ? "All"
                      : filterVal === "open"
                        ? "Open"
                        : "Closed"}
                  </button>
                ))}
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 8,
                  flex: "1 1 260px",
                  justifyContent: "flex-end",
                }}
              >
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter issues..."
                  aria-label="Filter issues"
                  style={{
                    flex: "1 1 180px",
                    maxWidth: 260,
                    padding: "8px 10px",
                    borderRadius: 8,
                    border: "1px solid var(--rs-border)",
                    background: "var(--rs-bg-input)",
                    color: "var(--rs-text-primary)",
                  }}
                />
                <button
                  type="button"
                  className="rs-btn rs-btn-primary"
                  onClick={() => setShowCreateForm((prev) => !prev)}
                >
                  {showCreateForm ? "Cancel" : "New issue"}
                </button>
              </div>
            </div>

            {showCreateForm ? (
              <form
                className="rs-card"
                onSubmit={handleCreateIssue}
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                <h2 style={{ margin: 0, fontSize: 17 }}>Open a new issue</h2>
                <div>
                  <label
                    htmlFor="issue-title"
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 600,
                      marginBottom: 6,
                    }}
                  >
                    Title *
                  </label>
                  <input
                    id="issue-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Brief issue summary"
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 8,
                      border: "1px solid var(--rs-border)",
                      background: "var(--rs-bg-input)",
                      color: "var(--rs-text-primary)",
                    }}
                  />
                </div>
                <div>
                  <label
                    htmlFor="issue-body"
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 600,
                      marginBottom: 6,
                    }}
                  >
                    Description
                  </label>
                  <textarea
                    id="issue-body"
                    rows={4}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Details or reproduction steps..."
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 8,
                      border: "1px solid var(--rs-border)",
                      background: "var(--rs-bg-input)",
                      color: "var(--rs-text-primary)",
                      resize: "vertical",
                    }}
                  />
                </div>
                <div>
                  <button
                    type="submit"
                    className="rs-btn rs-btn-primary"
                    disabled={createMutation.isPending}
                  >
                    {createMutation.isPending ? "Creating..." : "Create issue"}
                  </button>
                </div>
              </form>
            ) : null}

            <section className="rs-card">
              {issuesQuery.isPending ? (
                <SkeletonList rows={4} label="Loading issues" />
              ) : issuesApiErr ? (
                <ErrorState
                  message={issuesApiErr.message}
                  onRetry={() => void issuesQuery.refetch()}
                />
              ) : filteredIssues.length === 0 ? (
                <EmptyState
                  title="No matching issues"
                  description="Open a new issue or clear your filter to see issues."
                />
              ) : (
                <ul
                  style={{
                    listStyle: "none",
                    padding: 0,
                    margin: 0,
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  {filteredIssues.map((issue) => {
                    const authorId =
                      typeof issue.author === "object" ? issue.author.id : issue.author;
                    const authorName = getOwnerUsername(issue.author);
                    const canModify = Boolean(
                      user?.id && (authorId === user.id || repoOwnerId === user.id)
                    );

                    return (
                      <li
                        key={issue.id}
                        style={{
                          padding: 14,
                          borderRadius: 10,
                          border: "1px solid var(--rs-border)",
                          background: "var(--rs-bg-elevated)",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 10,
                          }}
                        >
                          <div>
                            <strong style={{ fontSize: 15 }}>
                              #{issue.number} {issue.title}
                            </strong>
                            <div
                              style={{
                                fontSize: 12,
                                color: "var(--rs-text-muted)",
                                marginTop: 4,
                              }}
                            >
                              Opened by @{authorName} · State: {issue.state}
                            </div>
                          </div>

                          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                            <span className="rs-badge">{issue.state}</span>
                            {canModify ? (
                              <>
                                <button
                                  type="button"
                                  className="rs-btn"
                                  disabled={updateMutation.isPending}
                                  onClick={() =>
                                    handleToggleState(issue.number, issue.state)
                                  }
                                >
                                  {issue.state === "open" ? "Close" : "Reopen"}
                                </button>
                                <button
                                  type="button"
                                  className="rs-btn"
                                  disabled={deleteMutation.isPending}
                                  onClick={() => handleDeleteIssue(issue.number)}
                                >
                                  Delete
                                </button>
                              </>
                            ) : null}
                          </div>
                        </div>
                        {issue.body ? (
                          <p
                            style={{
                              margin: "8px 0 0",
                              fontSize: 14,
                              color: "var(--rs-text-muted)",
                            }}
                          >
                            {issue.body}
                          </p>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        )}
      </main>
    </AppShell>
  );
};

export default IssuesPage;
