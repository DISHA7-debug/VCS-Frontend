import React, { Suspense, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AdaptiveShell } from "../components/AppShell";
import { FileTreeSidebar } from "../components/repo/FileTreeSidebar";
import { Badge, Button, Card, Input, Select } from "../components/ui/Primitives";
import {
  EmptyState,
  ErrorState,
  NotFoundState,
  SkeletonList,
} from "../components/ui/StateViews";

const CodeViewer = React.lazy(() =>
  import("../components/repo/CodeViewer").then((m) => ({ default: m.CodeViewer }))
);
const DiffViewer = React.lazy(() =>
  import("../components/repo/DiffViewer").then((m) => ({ default: m.DiffViewer }))
);
const MarkdownReadme = React.lazy(() =>
  import("../components/repo/MarkdownReadme").then((m) => ({
    default: m.MarkdownReadme,
  }))
);
const PullRequestsPanel = React.lazy(() =>
  import("../components/repo/PullRequestsPanel").then((m) => ({
    default: m.PullRequestsPanel,
  }))
);
const CollaboratorsSection = React.lazy(() =>
  import("../components/repo/CollaboratorsSection").then((m) => ({
    default: m.CollaboratorsSection,
  }))
);
import {
  useCompareRefsQuery,
  useDeleteRepoMutation,
  useRepoBlobQuery,
  useRepoBranchesQuery,
  useRepoCommitDetailQuery,
  useRepoCommitsInfiniteQuery,
  useRepoDetailQuery,
  useRepoStarQuery,
  useRepoTreeQuery,
  useToggleRepoStarMutation,
  useUpdateRepoMutation,
} from "../hooks/queries/useRepoQueries";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { toApiClientError } from "../lib/apiClient";
import {
  CLI_SOURCE_INSTALL_DOCS_URL,
  SHOW_PACKAGE_INSTALL_CMD,
  getCliRemoteBaseUrl,
} from "../lib/env";
import { formatRelativeTime, shortHash } from "../lib/format";
import { usePageMeta } from "../lib/pageMeta";
import { getOwnerUsername } from "../types/api";

type RepoTab = "code" | "commits" | "compare" | "pulls" | "settings";

interface RepoDetailsPageProps {
  initialTab?: RepoTab;
}

const RepoDetailsPage: React.FC<RepoDetailsPageProps> = ({ initialTab = "code" }) => {
  const {
    owner = "",
    name = "",
    hash: routeCommitHash,
    range: routeCompareRange,
  } = useParams<{ owner: string; name: string; hash?: string; range?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<RepoTab>(initialTab);
  const [selectedBranch, setSelectedBranch] = useState<string | null>(null);
  const [treePath, setTreePath] = useState("");
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);
  const [selectedCommitHash, setSelectedCommitHash] = useState<string | null>(
    routeCommitHash ?? null
  );
  const [compareRangeInput, setCompareRangeInput] = useState(
    routeCompareRange ? decodeURIComponent(routeCompareRange) : ""
  );
  const [activeCompareRange, setActiveCompareRange] = useState<string | null>(
    routeCompareRange ? decodeURIComponent(routeCompareRange) : null
  );
  const [draftDescription, setDraftDescription] = useState<string | null>(null);
  const [draftVisibility, setDraftVisibility] = useState<"public" | "private" | null>(
    null
  );
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (routeCommitHash) {
      setSelectedCommitHash(routeCommitHash);
      setActiveTab("commits");
    }
  }, [routeCommitHash]);

  useEffect(() => {
    if (routeCompareRange) {
      const decoded = decodeURIComponent(routeCompareRange);
      setCompareRangeInput(decoded);
      setActiveCompareRange(decoded);
      setActiveTab("compare");
    }
  }, [routeCompareRange]);

  const pageTitle =
    activeTab === "commits" && selectedCommitHash
      ? `Commit ${shortHash(selectedCommitHash, 8)} · ${owner}/${name} — RepoSphere`
      : activeTab === "compare" && activeCompareRange
        ? `Compare ${activeCompareRange} · ${owner}/${name} — RepoSphere`
        : `${owner}/${name} — RepoSphere`;

  usePageMeta({
    title: pageTitle,
    description: `Browse files, commits, and verified content-addressed changes for ${owner}/${name} on RepoSphere.`,
  });

  const repoQuery = useRepoDetailQuery(owner, name);
  const branchesQuery = useRepoBranchesQuery(owner, name);

  const repo = repoQuery.data;
  const branches = branchesQuery.data?.items ?? [];
  const activeBranch =
    selectedBranch ?? branches[0]?.name ?? repo?.defaultBranch ?? "main";
  const hasBranches = branches.length > 0 || Boolean(repo?.pushedAt);

  const treeQuery = useRepoTreeQuery(
    owner,
    name,
    activeBranch,
    treePath,
    Boolean(repo && hasBranches && activeTab === "code")
  );

  const rootReadmeEntry = useMemo(() => {
    if (treePath !== "" || selectedFilePath !== null) return null;
    const entries = treeQuery.data?.entries ?? [];
    return (
      entries.find(
        (entry) => entry.type === "blob" && entry.name.toLowerCase() === "readme.md"
      ) ?? null
    );
  }, [selectedFilePath, treePath, treeQuery.data?.entries]);

  const blobQuery = useRepoBlobQuery(owner, name, activeBranch, selectedFilePath);
  const readmeQuery = useRepoBlobQuery(
    owner,
    name,
    activeBranch,
    activeTab === "code" ? (rootReadmeEntry?.path ?? null) : null
  );

  const commitsQuery = useRepoCommitsInfiniteQuery(
    owner,
    name,
    activeBranch,
    Boolean(repo && hasBranches && (activeTab === "commits" || activeTab === "compare")),
    10
  );
  const commitDetailQuery = useRepoCommitDetailQuery(owner, name, selectedCommitHash);

  const commitDiffRange = useMemo(() => {
    const detail = commitDetailQuery.data;
    if (!detail || detail.parents.length === 0) return null;
    return `${detail.parents[0]}...${detail.hash}`;
  }, [commitDetailQuery.data]);

  const commitDiffQuery = useCompareRefsQuery(
    owner,
    name,
    activeTab === "commits" ? commitDiffRange : null
  );
  const compareQuery = useCompareRefsQuery(
    owner,
    name,
    activeTab === "compare" ? activeCompareRange : null
  );

  const commits = useMemo(
    () => commitsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [commitsQuery.data]
  );

  useEffect(() => {
    if (activeTab === "code" && owner && name) {
      void import("../components/repo/MarkdownReadme");
    }
  }, [activeTab, name, owner]);

  useEffect(() => {
    if (selectedFilePath) {
      void import("../components/repo/CodeViewer");
    }
  }, [selectedFilePath]);

  useEffect(() => {
    if (activeTab === "commits" || activeTab === "compare" || selectedCommitHash) {
      void import("../components/repo/DiffViewer");
    }
  }, [activeTab, selectedCommitHash]);

  const updateRepoMutation = useUpdateRepoMutation(owner, name);
  const deleteRepoMutation = useDeleteRepoMutation(owner, name);
  const starQuery = useRepoStarQuery(owner, name);
  const toggleStarMutation = useToggleRepoStarMutation(owner, name);

  const handleToggleStar = async () => {
    if (!user) {
      toast.info("Sign in to star repositories.");
      return;
    }
    try {
      const next = await toggleStarMutation.mutateAsync(Boolean(starQuery.data?.starred));
      toast.success(next.starred ? "Repository starred." : "Removed star.");
    } catch (err) {
      toast.error(toApiClientError(err).message);
    }
  };

  const ownerId = repo && typeof repo.owner === "object" ? repo.owner.id : repo?.owner;
  const isOwner = Boolean(user?.id && ownerId && user.id === ownerId);
  const effectiveDesc = draftDescription ?? repo?.description ?? "";
  const effectiveVis = draftVisibility ?? repo?.visibility ?? "public";

  const repoApiErr = repoQuery.isError ? toApiClientError(repoQuery.error) : null;
  const isNotFound = Boolean(
    repoApiErr && (repoApiErr.status === 404 || repoApiErr.code === "NOT_FOUND")
  );

  const cliSetupCommands = useMemo(() => {
    const cliApiOrigin = getCliRemoteBaseUrl();
    return [
      {
        label: "1. Authenticate the CLI",
        command: `reposphere login --api ${cliApiOrigin} --token-stdin`,
      },
      {
        label: "2. Initialize this repository locally",
        command: `reposphere init --remote ${cliApiOrigin}/${owner}/${name} --branch ${activeBranch}`,
      },
      {
        label: "3. Stage, commit, and push",
        command:
          'reposphere add .\nreposphere commit -m "Initial commit"\nreposphere push',
      },
    ];
  }, [activeBranch, name, owner]);

  const handleCopyCommand = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied CLI command.");
    } catch {
      toast.error("Clipboard copy was blocked.");
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateRepoMutation.mutateAsync({
        description: effectiveDesc.trim(),
        visibility: effectiveVis,
      });
      toast.success("Repository settings updated.");
    } catch (err) {
      toast.error(toApiClientError(err).message);
    }
  };

  const handleDeleteRepository = async () => {
    try {
      await deleteRepoMutation.mutateAsync();
      toast.success(`Deleted ${owner}/${name}`);
      navigate("/");
    } catch (err) {
      toast.error(toApiClientError(err).message);
    }
  };

  const handleCompareSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = compareRangeInput.trim();
    if (!trimmed.includes("...")) {
      toast.error("Compare range must use <base>...<head> format.");
      return;
    }
    setActiveCompareRange(trimmed);
  };

  const openParentCompare = (parentHash: string, commitHash: string) => {
    const range = `${parentHash}...${commitHash}`;
    setCompareRangeInput(range);
    setActiveCompareRange(range);
    setActiveTab("compare");
  };

  return (
    <AdaptiveShell>
      <main className="rs-page">
        {repoQuery.isPending ? (
          <Card>
            <SkeletonList rows={4} label="Loading repository details" />
          </Card>
        ) : isNotFound ? (
          <NotFoundState
            code="404"
            title="Repository not found"
            description="This repository does not exist or is not visible to your account."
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
        ) : repoApiErr ? (
          <ErrorState
            title="Repository unavailable"
            message={repoApiErr.message}
            onRetry={() => void repoQuery.refetch()}
          />
        ) : repo ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <Card>
              <div className="rs-page-header-row" style={{ marginBottom: 10 }}>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <nav aria-label="Repository breadcrumb">
                    <h1 style={{ margin: 0, fontSize: 22 }}>
                      <Link to={`/${getOwnerUsername(repo.owner)}`}>
                        {getOwnerUsername(repo.owner)}
                      </Link>
                      <span style={{ color: "var(--rs-text-muted)", margin: "0 6px" }}>
                        /
                      </span>
                      <span>{repo.name}</span>
                    </h1>
                  </nav>
                  <Badge variant={repo.visibility === "public" ? "success" : "warning"}>
                    {repo.visibility}
                  </Badge>
                  <Badge variant="info" className="rs-mono">
                    {activeBranch}
                  </Badge>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                    alignItems: "center",
                  }}
                >
                  <Link to={`/${owner}/${name}/issues`} className="rs-btn rs-btn-sm">
                    Issues ({repo.openIssueCount})
                  </Link>
                  <Button
                    size="sm"
                    variant={starQuery.data?.starred ? "primary" : "default"}
                    loading={toggleStarMutation.isPending}
                    onClick={() => void handleToggleStar()}
                  >
                    {starQuery.data?.starred ? "★ Starred" : "☆ Star"} (
                    {starQuery.data?.starCount ?? repo.starCount})
                  </Button>
                </div>
              </div>

              <p
                style={{
                  margin: "0 0 14px",
                  color: "var(--rs-text-muted)",
                  fontSize: 14,
                }}
              >
                {repo.description || "No description provided."}
              </p>

              <div
                role="tablist"
                aria-label="Repository sections"
                className="rs-repo-tabs"
              >
                {(["code", "commits", "compare", "pulls"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab}
                    className={`rs-btn rs-btn-sm ${activeTab === tab ? "rs-btn-primary" : ""}`}
                    onClick={() => setActiveTab(tab)}
                  >
                    {tab === "code"
                      ? "Code"
                      : tab === "commits"
                        ? "Commits"
                        : tab === "compare"
                          ? "Compare"
                          : "Pull Requests"}
                  </button>
                ))}
                {isOwner ? (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "settings"}
                    className={`rs-btn rs-btn-sm ${activeTab === "settings" ? "rs-btn-primary" : ""}`}
                    onClick={() => setActiveTab("settings")}
                  >
                    Settings
                  </button>
                ) : null}
              </div>
            </Card>

            {activeTab === "code" ? (
              branchesQuery.isPending ? (
                <Card>
                  <SkeletonList rows={3} label="Loading branches" />
                </Card>
              ) : !hasBranches ? (
                <Card>
                  <EmptyState
                    illustration="empty-repo"
                    title="Empty repository"
                    description={`No branches have been pushed yet. Push commits using the RepoSphere CLI to populate ${activeBranch}.`}
                  />
                  <div
                    className="rs-card-elevated"
                    style={{
                      marginTop: 16,
                      padding: "10px 14px",
                      borderRadius: "var(--rs-radius-md)",
                      border: "1px solid var(--rs-border)",
                      fontSize: 13,
                      color: "var(--rs-text-muted)",
                    }}
                  >
                    {SHOW_PACKAGE_INSTALL_CMD ? (
                      <>
                        Install CLI:{" "}
                        <code className="rs-mono">
                          npm install -g @disha7-debug/reposphere
                        </code>
                      </>
                    ) : (
                      <>
                        <Badge variant="neutral" style={{ marginRight: 8 }}>
                          Install from source
                        </Badge>
                        The npm CLI package is not published yet.{" "}
                        <a
                          href={CLI_SOURCE_INSTALL_DOCS_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Read the CLI setup docs
                        </a>
                        .
                      </>
                    )}
                  </div>
                  <div className="rs-cli-quickstart" style={{ marginTop: 14 }}>
                    {cliSetupCommands.map((step) => (
                      <div key={step.label} className="rs-cli-box">
                        <div className="rs-cli-box-header">
                          <span className="rs-mono-label">{step.label}</span>
                          <Button
                            size="sm"
                            onClick={() => void handleCopyCommand(step.command)}
                          >
                            Copy
                          </Button>
                        </div>
                        <pre className="rs-cli-pre">
                          <code>{step.command}</code>
                        </pre>
                      </div>
                    ))}
                  </div>
                </Card>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <Card style={{ padding: "14px 16px" }}>
                    <div className="rs-section-toolbar" style={{ marginBottom: 0 }}>
                      <label style={{ fontSize: 13, fontWeight: 600 }}>
                        Branch:{" "}
                        <select
                          aria-label="Select branch"
                          value={activeBranch}
                          onChange={(e) => {
                            setSelectedBranch(e.target.value);
                            setTreePath("");
                            setSelectedFilePath(null);
                          }}
                          className="rs-control"
                          style={{
                            display: "inline-block",
                            width: "auto",
                            marginLeft: 6,
                            padding: "6px 10px",
                          }}
                        >
                          {branches.map((b) => (
                            <option key={b.name} value={b.name}>
                              {b.name}
                            </option>
                          ))}
                        </select>
                      </label>

                      <nav
                        aria-label="Directory path breadcrumbs"
                        style={{ display: "flex", flexWrap: "wrap", gap: 6 }}
                      >
                        <Button
                          size="sm"
                          onClick={() => {
                            setTreePath("");
                            setSelectedFilePath(null);
                          }}
                        >
                          {repo.name}
                        </Button>
                        {treePath
                          .split("/")
                          .filter(Boolean)
                          .map((part, idx, arr) => {
                            const crumbPath = arr.slice(0, idx + 1).join("/");
                            return (
                              <Button
                                key={crumbPath}
                                size="sm"
                                onClick={() => {
                                  setTreePath(crumbPath);
                                  setSelectedFilePath(null);
                                }}
                              >
                                {part}
                              </Button>
                            );
                          })}
                      </nav>
                    </div>
                  </Card>

                  <div className="rs-code-layout">
                    {treeQuery.isPending ? (
                      <Card>
                        <SkeletonList rows={4} label="Loading repository files" />
                      </Card>
                    ) : treeQuery.isError ? (
                      <ErrorState
                        message={toApiClientError(treeQuery.error).message}
                        onRetry={() => void treeQuery.refetch()}
                      />
                    ) : (
                      <FileTreeSidebar
                        repoName={repo.name}
                        treePath={treePath}
                        entries={treeQuery.data?.entries ?? []}
                        selectedFilePath={selectedFilePath}
                        onSelectFolder={(path) => {
                          setTreePath(path);
                          setSelectedFilePath(null);
                        }}
                        onSelectFile={(path) => setSelectedFilePath(path)}
                      />
                    )}

                    <div
                      style={{
                        minWidth: 0,
                        display: "flex",
                        flexDirection: "column",
                        gap: 16,
                      }}
                    >
                      {selectedFilePath ? (
                        blobQuery.isPending ? (
                          <Card>
                            <SkeletonList rows={4} label="Loading file contents" />
                          </Card>
                        ) : blobQuery.isError ? (
                          <ErrorState
                            message={toApiClientError(blobQuery.error).message}
                            onRetry={() => void blobQuery.refetch()}
                          />
                        ) : blobQuery.data ? (
                          <Suspense
                            fallback={
                              <Card>
                                <SkeletonList rows={5} label="Loading code viewer" />
                              </Card>
                            }
                          >
                            <CodeViewer
                              path={selectedFilePath}
                              blob={blobQuery.data}
                              onClose={() => setSelectedFilePath(null)}
                            />
                          </Suspense>
                        ) : null
                      ) : rootReadmeEntry ? (
                        readmeQuery.isPending ? (
                          <Card>
                            <SkeletonList rows={3} label="Loading README" />
                          </Card>
                        ) : readmeQuery.data?.mode === "inline" ? (
                          <Suspense
                            fallback={
                              <Card>
                                <SkeletonList rows={3} label="Loading README" />
                              </Card>
                            }
                          >
                            <MarkdownReadme
                              source={readmeQuery.data.content ?? ""}
                              filename={rootReadmeEntry.name}
                            />
                          </Suspense>
                        ) : null
                      ) : (
                        <EmptyState
                          illustration="empty-repo"
                          title="Select a file to inspect"
                          description="Choose any file in the explorer tree on the left to inspect syntax-highlighted contents or download binary artifacts."
                        />
                      )}
                    </div>
                  </div>
                </div>
              )
            ) : null}

            {activeTab === "commits" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <Card>
                  <div className="rs-section-toolbar">
                    <div>
                      <div className="rs-mono-label" style={{ marginBottom: 4 }}>
                        Revision log
                      </div>
                      <h2 style={{ margin: 0, fontSize: 18 }}>
                        Commits on {activeBranch}
                      </h2>
                    </div>
                    <Badge variant="info" className="rs-mono">
                      {commits.length} loaded
                    </Badge>
                  </div>

                  {!hasBranches ? (
                    <p style={{ color: "var(--rs-text-muted)", margin: 0 }}>
                      No commits pushed yet.
                    </p>
                  ) : commitsQuery.isPending ? (
                    <SkeletonList rows={3} label="Loading commits" />
                  ) : commitsQuery.isError ? (
                    <ErrorState
                      message={toApiClientError(commitsQuery.error).message}
                      onRetry={() => void commitsQuery.refetch()}
                    />
                  ) : commits.length === 0 ? (
                    <p style={{ color: "var(--rs-text-muted)", margin: 0 }}>
                      No commits on this branch.
                    </p>
                  ) : (
                    <>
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
                        {commits.map((commit) => {
                          const isSelected = selectedCommitHash === commit.hash;
                          return (
                            <li
                              key={commit.hash}
                              className="rs-card-elevated"
                              style={{
                                padding: 14,
                                borderRadius: "var(--rs-radius-md)",
                                border: isSelected
                                  ? "1px solid var(--rs-border-focus)"
                                  : "1px solid var(--rs-border)",
                              }}
                            >
                              <div className="rs-commit-row">
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontWeight: 700, marginBottom: 4 }}>
                                    {commit.message}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: 12,
                                      color: "var(--rs-text-muted)",
                                      display: "flex",
                                      flexWrap: "wrap",
                                      gap: 8,
                                      alignItems: "center",
                                    }}
                                  >
                                    <span>{commit.author.name}</span>
                                    <span>·</span>
                                    <code className="rs-mono">
                                      {shortHash(commit.hash)}
                                    </code>
                                    <span>·</span>
                                    <span>
                                      {formatRelativeTime(
                                        commit.committedAt ||
                                          new Date(
                                            commit.author.timestampSeconds * 1000
                                          ).toISOString()
                                      )}
                                    </span>
                                  </div>
                                </div>

                                <div
                                  style={{ display: "flex", gap: 8, flexWrap: "wrap" }}
                                >
                                  <Button
                                    size="sm"
                                    variant={isSelected ? "primary" : "default"}
                                    onClick={() =>
                                      setSelectedCommitHash((prev) =>
                                        prev === commit.hash ? null : commit.hash
                                      )
                                    }
                                  >
                                    {isSelected ? "Hide detail" : "Inspect"}
                                  </Button>
                                  <Link
                                    to={`/${owner}/${name}/commits/${commit.hash}`}
                                    className="rs-btn rs-btn-sm"
                                  >
                                    Open page
                                  </Link>
                                  {commit.parents[0] ? (
                                    <Button
                                      size="sm"
                                      onClick={() =>
                                        openParentCompare(commit.parents[0]!, commit.hash)
                                      }
                                    >
                                      Compare parent
                                    </Button>
                                  ) : null}
                                </div>
                              </div>
                            </li>
                          );
                        })}
                      </ul>

                      {commitsQuery.hasNextPage ? (
                        <div style={{ marginTop: 14 }}>
                          <Button
                            disabled={commitsQuery.isFetchingNextPage}
                            onClick={() => void commitsQuery.fetchNextPage()}
                          >
                            {commitsQuery.isFetchingNextPage
                              ? "Loading more..."
                              : "Load more commits"}
                          </Button>
                        </div>
                      ) : null}
                    </>
                  )}
                </Card>

                {selectedCommitHash ? (
                  commitDetailQuery.isPending ? (
                    <Card>
                      <SkeletonList rows={3} label="Loading commit detail" />
                    </Card>
                  ) : commitDetailQuery.isError ? (
                    <ErrorState
                      message={toApiClientError(commitDetailQuery.error).message}
                      onRetry={() => void commitDetailQuery.refetch()}
                    />
                  ) : commitDetailQuery.data ? (
                    <Suspense
                      fallback={
                        <Card>
                          <SkeletonList rows={4} label="Loading commit diff" />
                        </Card>
                      }
                    >
                      <DiffViewer
                        title={commitDetailQuery.data.message}
                        baseHash={commitDetailQuery.data.parents[0]}
                        headHash={commitDetailQuery.data.hash}
                        commitDetail={commitDetailQuery.data}
                        compareData={commitDiffQuery.data ?? null}
                        onSelectParentCommit={(parent) => setSelectedCommitHash(parent)}
                        onCompareParent={openParentCompare}
                      />
                    </Suspense>
                  ) : null
                ) : null}
              </div>
            ) : null}

            {activeTab === "compare" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <Card>
                  <div className="rs-mono-label" style={{ marginBottom: 4 }}>
                    Diff inspector
                  </div>
                  <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Compare refs</h2>
                  <form
                    onSubmit={handleCompareSubmit}
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 10,
                      alignItems: "center",
                    }}
                  >
                    <input
                      type="text"
                      aria-label="Compare range (<base>...<head>)"
                      value={compareRangeInput}
                      onChange={(e) => setCompareRangeInput(e.target.value)}
                      placeholder="e.g. baseHash...headHash or branchA...branchB"
                      className="rs-control rs-mono"
                      style={{ flex: "1 1 280px" }}
                    />
                    <Button type="submit" variant="primary">
                      Compare
                    </Button>
                  </form>

                  {!activeCompareRange ? (
                    <p
                      style={{
                        margin: "12px 0 0",
                        color: "var(--rs-text-muted)",
                        fontSize: 14,
                      }}
                    >
                      Enter <code>&lt;base&gt;...&lt;head&gt;</code> or click{" "}
                      <strong>Compare parent</strong> on any commit in the Commits tab.
                    </p>
                  ) : null}
                </Card>

                {!activeCompareRange ? null : compareQuery.isPending ? (
                  <Card>
                    <SkeletonList rows={3} label="Comparing refs" />
                  </Card>
                ) : compareQuery.isError ? (
                  <ErrorState
                    message={toApiClientError(compareQuery.error).message}
                    onRetry={() => void compareQuery.refetch()}
                  />
                ) : compareQuery.data ? (
                  <Suspense
                    fallback={
                      <Card>
                        <SkeletonList rows={4} label="Loading comparison diff" />
                      </Card>
                    }
                  >
                    <DiffViewer
                      title={compareQuery.data.headCommit.message || "Ref comparison"}
                      baseHash={compareQuery.data.baseCommit.hash}
                      headHash={compareQuery.data.headCommit.hash}
                      compareData={compareQuery.data}
                    />
                  </Suspense>
                ) : null}
              </div>
            ) : null}

            {activeTab === "pulls" ? (
              <Suspense
                fallback={
                  <Card>
                    <SkeletonList rows={3} label="Loading pull requests" />
                  </Card>
                }
              >
                <PullRequestsPanel
                  owner={owner}
                  name={name}
                  branches={branches}
                  isOwner={isOwner}
                  onOpenCompare={(baseHash, headHash) =>
                    openParentCompare(baseHash, headHash)
                  }
                />
              </Suspense>
            ) : null}

            {activeTab === "settings" && isOwner ? (
              <Card>
                <div
                  style={{
                    maxWidth: 640,
                    display: "flex",
                    flexDirection: "column",
                    gap: 20,
                  }}
                >
                  <form
                    onSubmit={handleSaveSettings}
                    style={{ display: "flex", flexDirection: "column", gap: 14 }}
                  >
                    <h2 style={{ margin: 0, fontSize: 18 }}>Repository settings</h2>

                    <Input
                      id="settings-description"
                      label="Description"
                      value={effectiveDesc}
                      onChange={(e) => setDraftDescription(e.target.value)}
                    />

                    <Select
                      id="settings-visibility"
                      label="Visibility"
                      value={effectiveVis}
                      onChange={(e) =>
                        setDraftVisibility(e.target.value as "public" | "private")
                      }
                    >
                      <option value="public">Public</option>
                      <option value="private">Private</option>
                    </Select>

                    <div>
                      <Button
                        type="submit"
                        variant="primary"
                        loading={updateRepoMutation.isPending}
                      >
                        Save settings
                      </Button>
                    </div>
                  </form>

                  <Suspense
                    fallback={<SkeletonList rows={2} label="Loading collaborators" />}
                  >
                    <CollaboratorsSection owner={owner} name={name} />
                  </Suspense>

                  <div
                    style={{
                      borderTop: "1px solid var(--rs-border)",
                      paddingTop: 16,
                    }}
                  >
                    <h3 style={{ margin: "0 0 8px", fontSize: 16 }}>Danger zone</h3>
                    {!confirmDelete ? (
                      <Button variant="danger" onClick={() => setConfirmDelete(true)}>
                        Delete repository
                      </Button>
                    ) : (
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 8,
                          alignItems: "center",
                        }}
                      >
                        <span style={{ fontSize: 13, color: "var(--rs-danger-text)" }}>
                          Delete {owner}/{name} permanently?
                        </span>
                        <Button
                          variant="danger"
                          loading={deleteRepoMutation.isPending}
                          onClick={() => void handleDeleteRepository()}
                        >
                          Confirm delete
                        </Button>
                        <Button onClick={() => setConfirmDelete(false)}>Cancel</Button>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            ) : null}
          </div>
        ) : null}
      </main>
    </AdaptiveShell>
  );
};

export default RepoDetailsPage;
