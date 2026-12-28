import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AdaptiveShell } from "../components/AppShell";
import { Badge, Button, Card } from "../components/ui/Primitives";
import { EmptyState, ErrorState, SkeletonCard } from "../components/ui/StateViews";
import { usePublicReposQuery } from "../hooks/queries/useRepoQueries";
import { useAuth } from "../hooks/useAuth";
import { toApiClientError } from "../lib/apiClient";
import { usePageMeta } from "../lib/pageMeta";
import "../styles/landing.css";

function getRepoOwnerUsername(owner: string | { username: string }): string {
  return typeof owner === "object" && owner !== null ? owner.username : owner;
}

export const ExplorePage: React.FC = () => {
  usePageMeta({
    title: "Explore public repositories",
    description:
      "Discover public SHA-256 verified repositories hosted on RepoSphere with source trees, commit history, and issue trackers.",
  });

  const { user } = useAuth();
  const [searchInput, setSearchInput] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");

  const publicReposQuery = usePublicReposQuery(submittedSearch.trim() || undefined);
  const repos = publicReposQuery.data?.items ?? [];

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setSubmittedSearch(searchInput.trim());
  };

  const handleClear = () => {
    setSearchInput("");
    setSubmittedSearch("");
  };

  return (
    <AdaptiveShell>
      <main
        id="main-content"
        className="rs-page"
        style={{ display: "flex", flexDirection: "column", gap: 20 }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 14,
          }}
        >
          <div>
            <div className="rs-mono-label">PUBLIC INDEX</div>
            <h1 style={{ margin: "4px 0 6px", fontSize: 28, letterSpacing: "-0.02em" }}>
              Explore repositories
            </h1>
            <p style={{ margin: 0, color: "var(--rs-text-muted)", fontSize: 14 }}>
              Browse public repositories pushed over CLI or created via the API.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}
          >
            <input
              type="search"
              aria-label="Search public repositories"
              placeholder="Filter public repositories..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="rs-control"
              style={{ width: 260 }}
            />
            <Button type="submit" variant="primary" size="sm">
              Search
            </Button>
            {submittedSearch ? (
              <Button size="sm" onClick={handleClear}>
                Clear
              </Button>
            ) : null}
          </form>
        </div>

        {publicReposQuery.isPending ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 16,
            }}
          >
            <SkeletonCard rows={2} label="Loading public repositories" />
            <SkeletonCard rows={2} label="Loading public repositories" />
            <SkeletonCard rows={2} label="Loading public repositories" />
          </div>
        ) : publicReposQuery.isError ? (
          <ErrorState
            title="Unable to load public repositories"
            message={toApiClientError(publicReposQuery.error).message}
            onRetry={() => void publicReposQuery.refetch()}
          />
        ) : repos.length === 0 ? (
          <EmptyState
            illustration={submittedSearch ? "no-search" : "no-repos"}
            title={
              submittedSearch ? "No matching repositories" : "No public repositories yet"
            }
            description={
              submittedSearch
                ? `No public repositories matched "${submittedSearch}".`
                : "Seed demo repositories with npm run seed:demo or create a public repository after signing in."
            }
            action={
              submittedSearch ? (
                <Button onClick={handleClear}>Clear filter</Button>
              ) : (
                <Link to={user ? "/new" : "/register"} className="rs-btn rs-btn-primary">
                  {user ? "New repository" : "Get started"}
                </Link>
              )
            }
          />
        ) : (
          <>
            <div className="rs-table-wrap rs-explore-table">
              <table className="rs-table">
                <thead>
                  <tr>
                    <th>Repository</th>
                    <th>Description</th>
                    <th>Branch</th>
                    <th>Visibility</th>
                    <th>Issues</th>
                    <th>Size</th>
                  </tr>
                </thead>
                <tbody>
                  {repos.map((repo) => {
                    const ownerName = getRepoOwnerUsername(repo.owner);
                    return (
                      <tr key={repo.id}>
                        <td>
                          <Link
                            to={`/${encodeURIComponent(ownerName)}/${encodeURIComponent(repo.name)}`}
                            style={{ fontWeight: 600 }}
                          >
                            {ownerName}/{repo.name}
                          </Link>
                        </td>
                        <td style={{ color: "var(--rs-text-muted)", maxWidth: 360 }}>
                          {repo.description || "No description provided."}
                        </td>
                        <td>
                          <Badge variant="neutral">{repo.defaultBranch || "main"}</Badge>
                        </td>
                        <td>
                          <Badge variant="info">Public</Badge>
                        </td>
                        <td>{repo.openIssueCount ?? 0}</td>
                        <td className="rs-mono">
                          {Math.max(1, Math.round((repo.sizeBytes || 0) / 1024))} KB
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="rs-explore-cards">
              {repos.map((repo) => {
                const ownerName = getRepoOwnerUsername(repo.owner);
                return (
                  <Card key={repo.id}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: 10,
                        flexWrap: "wrap",
                      }}
                    >
                      <Link
                        to={`/${encodeURIComponent(ownerName)}/${encodeURIComponent(repo.name)}`}
                        style={{
                          fontWeight: 600,
                          color: "var(--rs-link)",
                          wordBreak: "break-word",
                        }}
                      >
                        {ownerName}/{repo.name}
                      </Link>
                      <Badge variant="info">Public</Badge>
                    </div>
                    <p
                      style={{
                        margin: "8px 0 12px",
                        color: "var(--rs-text-muted)",
                        fontSize: 13,
                      }}
                    >
                      {repo.description || "No description provided."}
                    </p>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 8,
                        alignItems: "center",
                        fontSize: 12,
                        color: "var(--rs-text-muted)",
                      }}
                    >
                      <Badge variant="neutral">{repo.defaultBranch || "main"}</Badge>
                      <span>{repo.openIssueCount ?? 0} open issues</span>
                      <span className="rs-mono">
                        {Math.max(1, Math.round((repo.sizeBytes || 0) / 1024))} KB
                      </span>
                    </div>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </main>
    </AdaptiveShell>
  );
};
