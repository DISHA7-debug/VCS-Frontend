import React from "react";
import { Link, useParams } from "react-router-dom";
import { AdaptiveShell } from "../components/AppShell";
import { EmptyState, ErrorState, SkeletonList } from "../components/ui/StateViews";
import { ContributionHeatmap } from "../components/user/ContributionHeatmap";
import {
  usePublicUserQuery,
  useUserActivityQuery,
  useUserReposQuery,
} from "../hooks/queries/useUserQueries";
import { useAuth } from "../hooks/useAuth";
import { toApiClientError } from "../lib/apiClient";
import { getOwnerUsername } from "../types/api";

const ProfilePage: React.FC = () => {
  const { username: routeUsername } = useParams<{ username?: string }>();
  const { user: currentUser } = useAuth();
  const targetUsername = routeUsername || currentUser?.username || "";

  const userQuery = usePublicUserQuery(targetUsername);
  const reposQuery = useUserReposQuery(targetUsername);
  const activityQuery = useUserActivityQuery(targetUsername);

  const profile = userQuery.data;
  const repos = reposQuery.data?.items ?? [];

  return (
    <AdaptiveShell>
      <main className="rs-page">
        {userQuery.isPending ? (
          <div className="rs-card">
            <SkeletonList rows={4} label="Loading profile" />
          </div>
        ) : userQuery.isError ? (
          <ErrorState
            title="Profile unavailable"
            message={toApiClientError(userQuery.error).message}
            onRetry={() => void userQuery.refetch()}
          />
        ) : profile ? (
          <div className="rs-profile-grid">
            <aside className="rs-card" aria-label="User summary">
              <div
                aria-hidden="true"
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: "50%",
                  background: "var(--rs-accent)",
                  color: "var(--rs-accent-text)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 32,
                  fontWeight: 800,
                  marginBottom: 14,
                }}
              >
                {profile.username.slice(0, 1).toUpperCase()}
              </div>

              <h1 style={{ margin: "0 0 6px", fontSize: 24 }}>@{profile.username}</h1>

              {profile.bio ? (
                <p style={{ margin: "0 0 12px", color: "var(--rs-text-muted)" }}>
                  {profile.bio}
                </p>
              ) : (
                <p
                  style={{
                    margin: "0 0 12px",
                    color: "var(--rs-text-muted)",
                    fontSize: 14,
                  }}
                >
                  No bio set yet.
                </p>
              )}

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 8,
                  marginBottom: 14,
                }}
              >
                <span className="rs-badge">Repositories: {profile.counts.repos}</span>
                {profile.createdAt ? (
                  <span className="rs-badge">
                    Joined {new Date(profile.createdAt).toLocaleDateString()}
                  </span>
                ) : null}
              </div>

              <p
                style={{
                  margin: 0,
                  padding: "8px 10px",
                  borderRadius: 8,
                  border: "1px dashed var(--rs-border)",
                  color: "var(--rs-text-muted)",
                  fontSize: 13,
                }}
              >
                Follow & social graph controls coming soon.
              </p>
            </aside>

            <section
              style={{ display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}
            >
              {activityQuery.isPending ? (
                <div className="rs-card">
                  <SkeletonList rows={3} label="Loading contribution activity" />
                </div>
              ) : activityQuery.isError ? (
                <ErrorState
                  title="Could not load contribution activity"
                  message={toApiClientError(activityQuery.error).message}
                  onRetry={() => void activityQuery.refetch()}
                />
              ) : activityQuery.data ? (
                <ContributionHeatmap
                  items={activityQuery.data.items}
                  totalCommits={activityQuery.data.totalCommits}
                  from={activityQuery.data.from}
                />
              ) : null}

              <div className="rs-card">
                <h2 style={{ margin: "0 0 14px", fontSize: 18 }}>Repositories</h2>
                {reposQuery.isPending ? (
                  <SkeletonList rows={3} label="Loading user repositories" />
                ) : reposQuery.isError ? (
                  <ErrorState
                    message={toApiClientError(reposQuery.error).message}
                    onRetry={() => void reposQuery.refetch()}
                  />
                ) : repos.length === 0 ? (
                  <EmptyState
                    title="No visible repositories"
                    description="Public repositories (and your own private ones) will appear here."
                  />
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {repos.map((repo) => {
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
                            <Link
                              to={`/${owner}/${repo.name}`}
                              style={{ fontWeight: 700 }}
                            >
                              {repo.name}
                            </Link>
                            <span className="rs-badge">{repo.visibility}</span>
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
              </div>
            </section>
          </div>
        ) : null}
      </main>
    </AdaptiveShell>
  );
};

export default ProfilePage;
