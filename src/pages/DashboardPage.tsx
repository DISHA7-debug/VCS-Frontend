import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AppShell } from "../components/AppShell";
import { Badge, Card } from "../components/ui/Primitives";
import { EmptyState, ErrorState, SkeletonList } from "../components/ui/StateViews";
import { ContributionHeatmap } from "../components/user/ContributionHeatmap";
import { usePublicReposQuery } from "../hooks/queries/useRepoQueries";
import { useMeQuery } from "../hooks/queries/useAccountQueries";
import { useUserActivityQuery, useUserReposQuery } from "../hooks/queries/useUserQueries";
import { useAuth } from "../hooks/useAuth";
import { toApiClientError } from "../lib/apiClient";
import { formatBytes, formatRelativeTime, getUtcDayRange } from "../lib/format";
import { usePageMeta } from "../lib/pageMeta";
import { getOwnerUsername, type SafeRepoDto } from "../types/api";

const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const meQuery = useMeQuery(Boolean(user));
  const effectiveUser = meQuery.data ?? user;
  const [sidebarFilter, setSidebarFilter] = useState("");
  const [publicSearch, setPublicSearch] = useState("");
  const [selectedRepoId, setSelectedRepoId] = useState<string | null>(null);

  usePageMeta({
    title: "Dashboard — RepoSphere",
    description: "Manage repositories, track commits, and monitor storage on RepoSphere.",
  });

  const range30d = useMemo(() => getUtcDayRange(30), []);
  const range365d = useMemo(() => getUtcDayRange(365), []);

  const userReposQuery = useUserReposQuery(user?.username);
  const publicReposQuery = usePublicReposQuery(publicSearch.trim() || undefined);
  const activity30dQuery = useUserActivityQuery(user?.username, range30d);
  const activityYearQuery = useUserActivityQuery(user?.username, range365d);

  const userRepos = useMemo(
    () => userReposQuery.data?.items ?? [],
    [userReposQuery.data]
  );

  const filteredUserRepos = useMemo(() => {
    const q = sidebarFilter.trim().toLowerCase();
    if (!q) return userRepos;
    return userRepos.filter(
      (repo) =>
        repo.name.toLowerCase().includes(q) || repo.description.toLowerCase().includes(q)
    );
  }, [sidebarFilter, userRepos]);

  const selectedRepo: SafeRepoDto | null = useMemo(() => {
    if (filteredUserRepos.length === 0) return null;
    if (selectedRepoId) {
      const found = filteredUserRepos.find((r) => r.id === selectedRepoId);
      if (found) return found;
    }
    return filteredUserRepos[0] ?? null;
  }, [filteredUserRepos, selectedRepoId]);

  const openIssueTotal = useMemo(
    () => userRepos.reduce((sum, repo) => sum + (repo.openIssueCount ?? 0), 0),
    [userRepos]
  );

  const publicRepos = publicReposQuery.data?.items ?? [];

  return (
    <AppShell>
      <div
        className="rs-page"
        style={{ display: "flex", flexDirection: "column", gap: 22 }}
      >
        <header className="rs-page-header-row">
          <div>
            <div className="rs-mono-label" style={{ marginBottom: 4 }}>
              Workspace overview
            </div>
            <h1 style={{ margin: 0, fontSize: 24 }}>Your Workspace</h1>
            <p style={{ margin: "4px 0 0", color: "var(--rs-text-muted)", fontSize: 14 }}>
              Signed in as <strong>@{user?.username}</strong>. Inspect repositories, track
              activity, or push new commits.
            </p>
          </div>
          <Link to="/new" className="rs-btn rs-btn-primary">
            New repository
          </Link>
        </header>

        <section className="rs-stat-grid" aria-label="Workspace statistics">
          <Card className="rs-stat-card">
            <div className="rs-mono-label">Repositories</div>
            <div className="rs-stat-value">
              {userReposQuery.isPending ? "—" : userRepos.length}
            </div>
            <div className="rs-stat-sub">Public & private repos owned</div>
          </Card>

          <Card className="rs-stat-card">
            <div className="rs-mono-label">Commits (30d)</div>
            <div className="rs-stat-value">
              {activity30dQuery.isPending
                ? "—"
                : activity30dQuery.isError
                  ? "0"
                  : (activity30dQuery.data?.totalCommits ?? 0)}
            </div>
            <div className="rs-stat-sub">Server UTC pushes recorded</div>
          </Card>

          <Card className="rs-stat-card">
            <div className="rs-mono-label">Open issues</div>
            <div className="rs-stat-value">
              {userReposQuery.isPending ? "—" : openIssueTotal}
            </div>
            <div className="rs-stat-sub">Across your repositories</div>
          </Card>

          <Card className="rs-stat-card">
            <div className="rs-mono-label">Storage used</div>
            <div className="rs-stat-value">
              {effectiveUser?.storageQuotaBytes && effectiveUser.storageQuotaBytes > 0
                ? `${formatBytes(effectiveUser.counts?.storageBytes ?? 0)} / ${formatBytes(effectiveUser.storageQuotaBytes)}`
                : formatBytes(effectiveUser?.counts?.storageBytes ?? 0)}
            </div>
            <div className="rs-stat-sub">
              {effectiveUser?.storageQuotaBytes && effectiveUser.storageQuotaBytes > 0
                ? "Allocated user storage quota"
                : "Content-addressed blob footprint"}
            </div>
          </Card>
        </section>

        <section className="rs-card" aria-label="Your repositories">
          <div className="rs-section-toolbar">
            <div>
              <h2 style={{ margin: 0, fontSize: 18 }}>Your repositories</h2>
              <p
                style={{ margin: "2px 0 0", fontSize: 13, color: "var(--rs-text-muted)" }}
              >
                Select a repository row to preview metadata or open it directly.
              </p>
            </div>
            <div
              style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}
            >
              <input
                type="search"
                value={sidebarFilter}
                onChange={(e) => setSidebarFilter(e.target.value)}
                placeholder="Filter your repositories..."
                aria-label="Filter your repositories"
                className="rs-control"
                style={{ width: "min(280px, 100%)" }}
              />
            </div>
          </div>

          {userReposQuery.isPending ? (
            <SkeletonList rows={4} label="Loading your repositories" />
          ) : userReposQuery.isError ? (
            <ErrorState
              message={toApiClientError(userReposQuery.error).message}
              onRetry={() => void userReposQuery.refetch()}
            />
          ) : filteredUserRepos.length === 0 ? (
            <EmptyState
              illustration={userRepos.length === 0 ? "no-repos" : "no-search"}
              title={
                userRepos.length === 0
                  ? "No repositories yet"
                  : "No repositories match your filter"
              }
              description={
                userRepos.length === 0
                  ? "Create your first repository to push commits with the RepoSphere CLI."
                  : "Try clearing the filter or creating a new repository."
              }
              action={
                userRepos.length === 0 ? (
                  <Link to="/new" className="rs-btn rs-btn-primary">
                    Create repository
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <>
              <div className="rs-table-wrap">
                <table className="rs-table">
                  <thead>
                    <tr>
                      <th>Repository</th>
                      <th>Visibility</th>
                      <th className="rs-col-hide-sm">Branch</th>
                      <th className="rs-col-hide-sm">Open issues</th>
                      <th className="rs-col-hide-sm">Updated</th>
                      <th aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUserRepos.map((repo) => {
                      const owner = getOwnerUsername(repo.owner);
                      const isSelected = selectedRepo?.id === repo.id;
                      return (
                        <tr
                          key={repo.id}
                          style={
                            isSelected
                              ? { background: "var(--rs-bg-elevated)" }
                              : undefined
                          }
                        >
                          <td>
                            <div
                              style={{ display: "flex", flexDirection: "column", gap: 2 }}
                            >
                              <button
                                type="button"
                                className="rs-table-link-btn"
                                onClick={() => setSelectedRepoId(repo.id)}
                              >
                                {owner}/{repo.name}
                              </button>
                              <span
                                style={{
                                  fontSize: 12,
                                  color: "var(--rs-text-muted)",
                                }}
                              >
                                {repo.description || "No description provided."}
                              </span>
                            </div>
                          </td>
                          <td>
                            <Badge
                              variant={
                                repo.visibility === "public" ? "success" : "warning"
                              }
                            >
                              {repo.visibility}
                            </Badge>
                          </td>
                          <td className="rs-col-hide-sm">
                            <Badge variant="neutral" className="rs-mono">
                              {repo.defaultBranch}
                            </Badge>
                          </td>
                          <td className="rs-col-hide-sm">{repo.openIssueCount}</td>
                          <td
                            className="rs-col-hide-sm"
                            style={{ color: "var(--rs-text-muted)", fontSize: 13 }}
                          >
                            {formatRelativeTime(repo.pushedAt ?? repo.updatedAt)}
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <Link
                              to={`/${owner}/${repo.name}`}
                              className="rs-btn rs-btn-sm"
                            >
                              Open
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {selectedRepo ? (
                <div
                  className="rs-card-elevated"
                  style={{
                    marginTop: 14,
                    padding: 14,
                    borderRadius: "var(--rs-radius-md)",
                    border: "1px solid var(--rs-border)",
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 10,
                      alignItems: "center",
                    }}
                  >
                    <span className="rs-mono-label">Selected</span>
                    <Link
                      to={`/${getOwnerUsername(selectedRepo.owner)}/${selectedRepo.name}`}
                      style={{ fontWeight: 700 }}
                    >
                      {getOwnerUsername(selectedRepo.owner)}/{selectedRepo.name}
                    </Link>
                    <Badge variant="neutral">{selectedRepo.visibility}</Badge>
                    <span style={{ fontSize: 13, color: "var(--rs-text-muted)" }}>
                      {formatBytes(selectedRepo.sizeBytes)} · Open issues:{" "}
                      {selectedRepo.openIssueCount}
                    </span>
                  </div>
                  <Link
                    to={`/${getOwnerUsername(selectedRepo.owner)}/${selectedRepo.name}`}
                    className="rs-btn rs-btn-sm rs-btn-primary"
                  >
                    Browse code
                  </Link>
                </div>
              ) : null}
            </>
          )}
        </section>

        {activityYearQuery.data ? (
          <ContributionHeatmap
            items={activityYearQuery.data.items}
            totalCommits={activityYearQuery.data.totalCommits}
            from={activityYearQuery.data.from}
          />
        ) : null}

        <section className="rs-card" aria-label="Explore public repositories">
          <div className="rs-section-toolbar">
            <div>
              <h2 style={{ margin: 0, fontSize: 18 }}>Explore public repositories</h2>
              <p
                style={{ margin: "2px 0 0", fontSize: 13, color: "var(--rs-text-muted)" }}
              >
                Browse public codebases hosted on this RepoSphere instance.
              </p>
            </div>
            <input
              type="search"
              value={publicSearch}
              onChange={(e) => setPublicSearch(e.target.value)}
              placeholder="Search public repositories..."
              aria-label="Search public repositories"
              className="rs-control"
              style={{ width: "min(280px, 100%)" }}
            />
          </div>

          {publicReposQuery.isPending ? (
            <SkeletonList rows={3} label="Loading public repositories" />
          ) : publicReposQuery.isError ? (
            <ErrorState
              message={toApiClientError(publicReposQuery.error).message}
              onRetry={() => void publicReposQuery.refetch()}
            />
          ) : publicRepos.length === 0 ? (
            <EmptyState
              illustration="no-search"
              title="No public repositories found"
              description="Try another search query or check Explore."
            />
          ) : (
            <div className="rs-repo-card-grid">
              {publicRepos.map((repo) => {
                const owner = getOwnerUsername(repo.owner);
                return (
                  <Card key={repo.id} elevated className="rs-repo-mini-card">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: 8,
                        marginBottom: 6,
                      }}
                    >
                      <Link
                        to={`/${owner}/${repo.name}`}
                        style={{ fontWeight: 700, fontSize: 15 }}
                      >
                        {owner}/{repo.name}
                      </Link>
                      <Badge variant="neutral" className="rs-mono">
                        {repo.defaultBranch}
                      </Badge>
                    </div>
                    <p
                      style={{
                        margin: "0 0 10px",
                        fontSize: 13,
                        color: "var(--rs-text-muted)",
                      }}
                    >
                      {repo.description || "No description provided."}
                    </p>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 12,
                        color: "var(--rs-text-muted)",
                      }}
                    >
                      <span>{repo.openIssueCount} open issues</span>
                      <span>{formatRelativeTime(repo.pushedAt ?? repo.updatedAt)}</span>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
};

export default DashboardPage;
