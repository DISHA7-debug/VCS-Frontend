import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AppShell } from "../components/AppShell";
import { EmptyState, ErrorState, SkeletonList } from "../components/ui/StateViews";
import { usePublicReposQuery } from "../hooks/queries/useRepoQueries";
import { useUserReposQuery } from "../hooks/queries/useUserQueries";
import { useAuth } from "../hooks/useAuth";
import { toApiClientError } from "../lib/apiClient";
import { getOwnerUsername, type SafeRepoDto } from "../types/api";

const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [sidebarFilter, setSidebarFilter] = useState("");
  const [publicSearch, setPublicSearch] = useState("");
  const [selectedRepoId, setSelectedRepoId] = useState<string | null>(null);

  const userReposQuery = useUserReposQuery(user?.username);
  const publicReposQuery = usePublicReposQuery(publicSearch.trim() || undefined);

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

  const publicRepos = publicReposQuery.data?.items ?? [];

  return (
    <AppShell>
      <div className="rs-page rs-dashboard-grid">
        <aside className="rs-card" aria-label="Your repositories">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              marginBottom: 12,
            }}
          >
            <h2 style={{ margin: 0, fontSize: 16 }}>Your repositories</h2>
            <Link to="/new" className="rs-btn rs-btn-primary">
              New
            </Link>
          </div>

          <input
            type="search"
            value={sidebarFilter}
            onChange={(e) => setSidebarFilter(e.target.value)}
            placeholder="Filter your repositories..."
            aria-label="Filter your repositories"
            style={{
              width: "100%",
              padding: "8px 10px",
              borderRadius: 8,
              border: "1px solid var(--rs-border)",
              background: "var(--rs-bg-input)",
              color: "var(--rs-text-primary)",
              marginBottom: 12,
            }}
          />

          {userReposQuery.isPending ? (
            <SkeletonList rows={4} label="Loading your repositories" />
          ) : userReposQuery.isError ? (
            <ErrorState
              message={toApiClientError(userReposQuery.error).message}
              onRetry={() => void userReposQuery.refetch()}
            />
          ) : filteredUserRepos.length === 0 ? (
            <p style={{ color: "var(--rs-text-muted)", fontSize: 14, margin: 0 }}>
              {userRepos.length === 0
                ? "You do not have any repositories yet."
                : "No repositories match your filter."}
            </p>
          ) : (
            <ul
              style={{
                listStyle: "none",
                padding: 0,
                margin: 0,
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              {filteredUserRepos.map((repo) => {
                const owner = getOwnerUsername(repo.owner);
                const isSelected = selectedRepo?.id === repo.id;
                return (
                  <li
                    key={repo.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedRepoId(repo.id)}
                      style={{
                        flex: 1,
                        textAlign: "left",
                        padding: "7px 9px",
                        borderRadius: 8,
                        border: isSelected
                          ? "1px solid var(--rs-border-focus)"
                          : "1px solid transparent",
                        background: isSelected ? "var(--rs-bg-elevated)" : "transparent",
                        color: "var(--rs-link)",
                        fontWeight: isSelected ? 700 : 500,
                        cursor: "pointer",
                      }}
                    >
                      {owner}/{repo.name}
                    </button>
                    <Link
                      to={`/${owner}/${repo.name}`}
                      style={{ fontSize: 12, whiteSpace: "nowrap" }}
                    >
                      Open
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <main style={{ display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}>
          <section className="rs-card">
            <h1 style={{ margin: "0 0 6px", fontSize: 24 }}>Your Workspace</h1>
            <p style={{ margin: "0 0 18px", color: "var(--rs-text-muted)" }}>
              Signed in as <strong>@{user?.username}</strong>. Select a repository or
              explore public repositories below.
            </p>

            {userReposQuery.isPending ? (
              <SkeletonList rows={2} label="Loading selected repository" />
            ) : selectedRepo ? (
              <div
                style={{
                  border: "1px solid var(--rs-border)",
                  borderRadius: 10,
                  padding: 16,
                  background: "var(--rs-bg-elevated)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <Link
                    to={`/${getOwnerUsername(selectedRepo.owner)}/${selectedRepo.name}`}
                    style={{ fontSize: 18, fontWeight: 700 }}
                  >
                    {getOwnerUsername(selectedRepo.owner)}/{selectedRepo.name}
                  </Link>
                  <span className="rs-badge">{selectedRepo.visibility}</span>
                </div>
                <p style={{ margin: "0 0 10px", color: "var(--rs-text-muted)" }}>
                  {selectedRepo.description || "No description provided."}
                </p>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 14,
                    fontSize: 13,
                    color: "var(--rs-text-muted)",
                  }}
                >
                  <span>Default branch: {selectedRepo.defaultBranch}</span>
                  <span>Open issues: {selectedRepo.openIssueCount}</span>
                </div>
              </div>
            ) : (
              <EmptyState
                title="No repositories yet"
                description="Create your first repository to start tracking code and issues."
                action={
                  <Link to="/new" className="rs-btn rs-btn-primary">
                    Create repository
                  </Link>
                }
              />
            )}
          </section>

          <section className="rs-card">
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                marginBottom: 14,
              }}
            >
              <h2 style={{ margin: 0, fontSize: 18 }}>Public repositories</h2>
              <input
                type="search"
                value={publicSearch}
                onChange={(e) => setPublicSearch(e.target.value)}
                placeholder="Search public repositories..."
                aria-label="Search public repositories"
                style={{
                  padding: "7px 10px",
                  borderRadius: 8,
                  border: "1px solid var(--rs-border)",
                  background: "var(--rs-bg-input)",
                  color: "var(--rs-text-primary)",
                  minWidth: 210,
                }}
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
              <p style={{ color: "var(--rs-text-muted)", margin: 0 }}>
                No public repositories match your query.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {publicRepos.map((repo) => {
                  const owner = getOwnerUsername(repo.owner);
                  return (
                    <div
                      key={repo.id}
                      style={{
                        padding: 12,
                        borderRadius: 8,
                        border: "1px solid var(--rs-border)",
                        background: "var(--rs-bg-elevated)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          justifyContent: "space-between",
                          gap: 8,
                        }}
                      >
                        <Link to={`/${owner}/${repo.name}`} style={{ fontWeight: 700 }}>
                          {owner}/{repo.name}
                        </Link>
                        <span className="rs-badge">
                          Open issues: {repo.openIssueCount}
                        </span>
                      </div>
                      {repo.description ? (
                        <p
                          style={{
                            margin: "6px 0 0",
                            fontSize: 14,
                            color: "var(--rs-text-muted)",
                          }}
                        >
                          {repo.description}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>
    </AppShell>
  );
};

export default DashboardPage;
