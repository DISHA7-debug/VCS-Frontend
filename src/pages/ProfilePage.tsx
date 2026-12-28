import React, { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { AdaptiveShell } from "../components/AppShell";
import { Avatar } from "../components/ui/Avatar";
import { Badge, Button, Card } from "../components/ui/Primitives";
import {
  EmptyState,
  ErrorState,
  NotFoundState,
  SkeletonList,
} from "../components/ui/StateViews";
import { ContributionHeatmap } from "../components/user/ContributionHeatmap";
import {
  usePublicUserQuery,
  useToggleUserFollowMutation,
  useUserActivityQuery,
  useUserFollowQuery,
  useUserReposQuery,
} from "../hooks/queries/useUserQueries";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { toApiClientError } from "../lib/apiClient";
import {
  formatBytes,
  formatDateShort,
  formatRelativeTime,
  getUtcDayRange,
} from "../lib/format";
import { usePageMeta } from "../lib/pageMeta";
import { getOwnerUsername } from "../types/api";

const ProfilePage: React.FC = () => {
  const { username: routeUsername } = useParams<{ username?: string }>();
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const targetUsername = routeUsername || currentUser?.username || "";

  usePageMeta({
    title: targetUsername ? `@${targetUsername} — RepoSphere` : "Profile — RepoSphere",
    description: targetUsername
      ? `Public repositories and contribution activity for @${targetUsername} on RepoSphere.`
      : "User profile on RepoSphere.",
  });

  const yearRange = useMemo(() => getUtcDayRange(365), []);

  const userQuery = usePublicUserQuery(targetUsername);
  const followQuery = useUserFollowQuery(targetUsername);
  const toggleFollowMutation = useToggleUserFollowMutation(targetUsername);
  const reposQuery = useUserReposQuery(targetUsername);
  const activityQuery = useUserActivityQuery(targetUsername, yearRange);

  const profile = userQuery.data;
  const repos = reposQuery.data?.items ?? [];
  const followersCount =
    followQuery.data?.followersCount ?? profile?.counts.followers ?? 0;
  const followingCount =
    followQuery.data?.followingCount ?? profile?.counts.following ?? 0;

  const handleToggleFollow = async () => {
    if (!currentUser) {
      toast.info("Sign in to follow developers.");
      return;
    }
    try {
      const next = await toggleFollowMutation.mutateAsync(
        Boolean(followQuery.data?.following)
      );
      toast.success(
        next.following
          ? `Following @${profile?.username}`
          : `Unfollowed @${profile?.username}`
      );
    } catch (err) {
      toast.error(toApiClientError(err).message);
    }
  };

  return (
    <AdaptiveShell>
      <main className="rs-page">
        {userQuery.isPending ? (
          <Card>
            <SkeletonList rows={4} label="Loading profile" />
          </Card>
        ) : userQuery.isError ? (
          toApiClientError(userQuery.error).status === 404 ? (
            <NotFoundState
              code="404"
              title="Profile not found"
              description="This account does not exist or is not visible."
              action={
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "center",
                    gap: 10,
                  }}
                >
                  <Link to="/" className="rs-btn rs-btn-primary">
                    Home
                  </Link>
                  <Link to="/explore" className="rs-btn">
                    Explore
                  </Link>
                </div>
              }
            />
          ) : (
            <ErrorState
              title="Profile unavailable"
              message={toApiClientError(userQuery.error).message}
              onRetry={() => void userQuery.refetch()}
            />
          )
        ) : profile ? (
          <div className="rs-profile-grid">
            <aside className="rs-card" aria-label="User summary">
              <div style={{ marginBottom: 14 }}>
                <Avatar username={profile.username} src={profile.avatarUrl} size={88} />
              </div>

              <h1 style={{ margin: "0 0 6px", fontSize: 24 }}>@{profile.username}</h1>

              <p
                style={{
                  margin: "0 0 14px",
                  color: "var(--rs-text-muted)",
                  fontSize: profile.bio ? 15 : 14,
                }}
              >
                {profile.bio || "No bio set yet."}
              </p>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 8,
                  marginBottom: 16,
                }}
              >
                <Badge variant="info">Repositories: {profile.counts.repos}</Badge>
                <Badge variant="neutral">{followersCount} Followers</Badge>
                <Badge variant="neutral">{followingCount} Following</Badge>
                <Badge variant="neutral">
                  Storage: {formatBytes(profile.counts.storageBytes)}
                </Badge>
                {profile.createdAt ? (
                  <Badge variant="neutral">
                    Joined {formatDateShort(profile.createdAt)}
                  </Badge>
                ) : null}
              </div>

              {currentUser?.username === profile.username ? (
                <Link
                  to="/settings/profile"
                  className="rs-btn rs-btn-sm"
                  style={{ width: "100%", marginBottom: 12 }}
                >
                  Edit profile in Settings
                </Link>
              ) : currentUser ? (
                <Button
                  size="sm"
                  variant={followQuery.data?.following ? "default" : "primary"}
                  loading={toggleFollowMutation.isPending}
                  onClick={() => void handleToggleFollow()}
                  style={{ width: "100%", marginBottom: 12 }}
                >
                  {followQuery.data?.following ? "Following" : "Follow"}
                </Button>
              ) : (
                <Link
                  to="/login"
                  className="rs-btn rs-btn-sm rs-btn-primary"
                  style={{ width: "100%", marginBottom: 12 }}
                >
                  Sign in to follow
                </Link>
              )}
            </aside>

            <section
              style={{ display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}
            >
              {activityQuery.isPending ? (
                <Card>
                  <SkeletonList rows={3} label="Loading contribution activity" />
                </Card>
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

              <Card>
                <div className="rs-section-toolbar">
                  <div>
                    <div className="rs-mono-label" style={{ marginBottom: 4 }}>
                      Codebases
                    </div>
                    <h2 style={{ margin: 0, fontSize: 18 }}>Repositories</h2>
                  </div>
                  <Badge variant="neutral">{repos.length} visible</Badge>
                </div>

                {reposQuery.isPending ? (
                  <SkeletonList rows={3} label="Loading repositories" />
                ) : reposQuery.isError ? (
                  <ErrorState
                    message={toApiClientError(reposQuery.error).message}
                    onRetry={() => void reposQuery.refetch()}
                  />
                ) : repos.length === 0 ? (
                  <EmptyState
                    illustration="no-repos"
                    title="No visible repositories"
                    description="No public repositories have been created yet."
                  />
                ) : (
                  <div className="rs-repo-card-grid">
                    {repos.map((repo) => {
                      const repoOwner = getOwnerUsername(repo.owner);
                      return (
                        <Card key={repo.id} elevated className="rs-repo-mini-card">
                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 8,
                              marginBottom: 6,
                            }}
                          >
                            <Link
                              to={`/${repoOwner}/${repo.name}`}
                              style={{ fontWeight: 700, fontSize: 16 }}
                            >
                              {repo.name}
                            </Link>
                            <Badge
                              variant={
                                repo.visibility === "public" ? "success" : "warning"
                              }
                            >
                              {repo.visibility}
                            </Badge>
                          </div>
                          <p
                            style={{
                              margin: "0 0 10px",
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
                              justifyContent: "space-between",
                              gap: 8,
                              fontSize: 12,
                              color: "var(--rs-text-muted)",
                            }}
                          >
                            <span className="rs-mono">{repo.defaultBranch}</span>
                            <span>{repo.openIssueCount} open issues</span>
                            <span>
                              {formatRelativeTime(repo.pushedAt ?? repo.updatedAt)}
                            </span>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </Card>
            </section>
          </div>
        ) : null}
      </main>
    </AdaptiveShell>
  );
};

export default ProfilePage;
