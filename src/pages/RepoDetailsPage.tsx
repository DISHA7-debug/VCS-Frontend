import React, { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import { EmptyState, ErrorState, SkeletonList } from "../components/ui/StateViews";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import {
  useDeleteRepoMutation,
  useRepoBlobQuery,
  useRepoBranchesQuery,
  useRepoCommitsQuery,
  useRepoDetailQuery,
  useRepoTreeQuery,
  useUpdateRepoMutation,
} from "../hooks/queries/useRepoQueries";
import { toApiClientError } from "../lib/apiClient";
import { getOwnerUsername } from "../types/api";

type RepoTab = "code" | "commits" | "pulls" | "settings";

const RepoDetailsPage: React.FC = () => {
  const { owner = "", name = "" } = useParams<{ owner: string; name: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<RepoTab>("code");
  const [selectedBranch, setSelectedBranch] = useState<string | null>(null);
  const [treePath, setTreePath] = useState("");
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);
  const [draftDescription, setDraftDescription] = useState<string | null>(null);
  const [draftVisibility, setDraftVisibility] = useState<"public" | "private" | null>(
    null
  );
  const [confirmDelete, setConfirmDelete] = useState(false);

  const repoQuery = useRepoDetailQuery(owner, name);
  const branchesQuery = useRepoBranchesQuery(owner, name);

  const repo = repoQuery.data;
  const branches = branchesQuery.data?.items ?? [];
  const activeBranch =
    selectedBranch ?? branches[0]?.name ?? repo?.defaultBranch ?? "main";
  const hasBranches = branches.length > 0;

  const treeQuery = useRepoTreeQuery(
    owner,
    name,
    activeBranch,
    treePath,
    Boolean(repo && hasBranches && activeTab === "code")
  );
  const blobQuery = useRepoBlobQuery(owner, name, activeBranch, selectedFilePath);
  const commitsQuery = useRepoCommitsQuery(
    owner,
    name,
    activeBranch,
    Boolean(repo && hasBranches && activeTab === "commits")
  );

  const updateRepoMutation = useUpdateRepoMutation(owner, name);
  const deleteRepoMutation = useDeleteRepoMutation(owner, name);

  const ownerId = repo && typeof repo.owner === "object" ? repo.owner.id : repo?.owner;
  const isOwner = Boolean(user?.id && ownerId && user.id === ownerId);
  const effectiveDesc = draftDescription ?? repo?.description ?? "";
  const effectiveVis = draftVisibility ?? repo?.visibility ?? "public";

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

  return (
    <>
      <Navbar />

      <main className="rs-page">
        {repoQuery.isPending ? (
          <div className="rs-card">
            <SkeletonList rows={4} label="Loading repository details" />
          </div>
        ) : repoQuery.isError ? (
          <ErrorState
            title="Repository unavailable"
            message={toApiClientError(repoQuery.error).message}
            onRetry={() => void repoQuery.refetch()}
          />
        ) : repo ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <section className="rs-card">
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  marginBottom: 8,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <h1 style={{ margin: 0, fontSize: 22 }}>
                    <Link to={`/${getOwnerUsername(repo.owner)}`}>
                      {getOwnerUsername(repo.owner)}
                    </Link>
                    {" / "}
                    {repo.name}
                  </h1>
                  <span className="rs-badge">{repo.visibility}</span>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <Link to={`/${owner}/${name}/issues`} className="rs-btn">
                    Issues ({repo.openIssueCount})
                  </Link>
                  <span className="rs-badge" style={{ alignSelf: "center" }}>
                    Starring coming soon
                  </span>
                </div>
              </div>

              <p style={{ margin: "0 0 14px", color: "var(--rs-text-muted)" }}>
                {repo.description || "No description provided."}
              </p>

              <div
                role="tablist"
                aria-label="Repository sections"
                style={{ display: "flex", flexWrap: "wrap", gap: 8 }}
              >
                {(["code", "commits", "pulls"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab}
                    className={`rs-btn ${activeTab === tab ? "rs-btn-primary" : ""}`}
                    onClick={() => setActiveTab(tab)}
                  >
                    {tab === "code"
                      ? "Code"
                      : tab === "commits"
                        ? "Commits"
                        : "Pull Requests"}
                  </button>
                ))}
                {isOwner ? (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "settings"}
                    className={`rs-btn ${activeTab === "settings" ? "rs-btn-primary" : ""}`}
                    onClick={() => setActiveTab("settings")}
                  >
                    Settings
                  </button>
                ) : null}
              </div>
            </section>

            {activeTab === "code" ? (
              branchesQuery.isPending ? (
                <div className="rs-card">
                  <SkeletonList rows={3} label="Loading branches" />
                </div>
              ) : !hasBranches ? (
                <EmptyState
                  title="Empty repository"
                  description={`No branches have been pushed yet. Push commits using the RepoSphere CLI to populate ${activeBranch}.`}
                />
              ) : (
                <section
                  className="rs-card"
                  style={{ display: "flex", flexDirection: "column", gap: 14 }}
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
                    <label style={{ fontSize: 13, fontWeight: 600 }}>
                      Branch:{" "}
                      <select
                        value={activeBranch}
                        onChange={(e) => {
                          setSelectedBranch(e.target.value);
                          setTreePath("");
                          setSelectedFilePath(null);
                        }}
                        style={{
                          marginLeft: 6,
                          padding: "6px 10px",
                          borderRadius: 8,
                          border: "1px solid var(--rs-border)",
                          background: "var(--rs-bg-input)",
                          color: "var(--rs-text-primary)",
                        }}
                      >
                        {branches.map((b) => (
                          <option key={b.name} value={b.name}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div
                      style={{ display: "flex", flexWrap: "wrap", gap: 6, fontSize: 13 }}
                    >
                      <button
                        type="button"
                        className="rs-btn"
                        onClick={() => {
                          setTreePath("");
                          setSelectedFilePath(null);
                        }}
                      >
                        {repo.name}
                      </button>
                      {treePath
                        .split("/")
                        .filter(Boolean)
                        .map((part, idx, arr) => {
                          const crumbPath = arr.slice(0, idx + 1).join("/");
                          return (
                            <button
                              key={crumbPath}
                              type="button"
                              className="rs-btn"
                              onClick={() => {
                                setTreePath(crumbPath);
                                setSelectedFilePath(null);
                              }}
                            >
                              {part}
                            </button>
                          );
                        })}
                    </div>
                  </div>

                  {treeQuery.isPending ? (
                    <SkeletonList rows={4} label="Loading repository files" />
                  ) : treeQuery.isError ? (
                    <ErrorState
                      message={toApiClientError(treeQuery.error).message}
                      onRetry={() => void treeQuery.refetch()}
                    />
                  ) : (
                    <ul
                      style={{
                        listStyle: "none",
                        padding: 0,
                        margin: 0,
                        border: "1px solid var(--rs-border)",
                        borderRadius: 10,
                        overflow: "hidden",
                      }}
                    >
                      {treeQuery.data?.entries.map((entry) => (
                        <li
                          key={entry.path}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            padding: "10px 14px",
                            borderBottom: "1px solid var(--rs-border)",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              if (entry.type === "tree") {
                                setTreePath(entry.path);
                                setSelectedFilePath(null);
                              } else {
                                setSelectedFilePath(entry.path);
                              }
                            }}
                            style={{
                              background: "transparent",
                              border: "none",
                              color: "var(--rs-link)",
                              fontWeight: 600,
                              cursor: "pointer",
                              padding: 0,
                            }}
                          >
                            {entry.type === "tree" ? `[dir] ${entry.name}` : entry.name}
                          </button>
                          {entry.size !== undefined ? (
                            <span style={{ color: "var(--rs-text-muted)", fontSize: 12 }}>
                              {entry.size} B
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}

                  {selectedFilePath ? (
                    <div
                      style={{
                        border: "1px solid var(--rs-border)",
                        borderRadius: 10,
                        padding: 14,
                        background: "var(--rs-bg-input)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 10,
                        }}
                      >
                        <strong>{selectedFilePath}</strong>
                        <button
                          type="button"
                          className="rs-btn"
                          onClick={() => setSelectedFilePath(null)}
                        >
                          Close file
                        </button>
                      </div>
                      {blobQuery.isPending ? (
                        <SkeletonList rows={3} label="Loading file contents" />
                      ) : blobQuery.isError ? (
                        <ErrorState
                          message={toApiClientError(blobQuery.error).message}
                          onRetry={() => void blobQuery.refetch()}
                        />
                      ) : blobQuery.data?.mode === "inline" ? (
                        <pre
                          style={{
                            margin: 0,
                            overflowX: "auto",
                            whiteSpace: "pre-wrap",
                            wordBreak: "break-word",
                            fontSize: 13,
                          }}
                        >
                          <code>{blobQuery.data.content ?? ""}</code>
                        </pre>
                      ) : blobQuery.data?.downloadUrl ? (
                        <p style={{ margin: 0, fontSize: 14 }}>
                          {blobQuery.data.binary
                            ? "Binary file preview is not shown inline. "
                            : "Large file is available via download. "}
                          <a
                            href={blobQuery.data.downloadUrl}
                            rel="noopener noreferrer"
                            download={blobQuery.data.filename}
                          >
                            Download {blobQuery.data.filename}
                          </a>
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </section>
              )
            ) : null}

            {activeTab === "commits" ? (
              <section className="rs-card">
                <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>
                  Commits on {activeBranch}
                </h2>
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
                ) : (commitsQuery.data?.items ?? []).length === 0 ? (
                  <p style={{ color: "var(--rs-text-muted)", margin: 0 }}>
                    No commits on this branch.
                  </p>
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
                    {(commitsQuery.data?.items ?? []).map((commit) => (
                      <li
                        key={commit.hash}
                        style={{
                          padding: 12,
                          borderRadius: 8,
                          border: "1px solid var(--rs-border)",
                          background: "var(--rs-bg-elevated)",
                        }}
                      >
                        <div style={{ fontWeight: 700, marginBottom: 4 }}>
                          {commit.message}
                        </div>
                        <div style={{ fontSize: 12, color: "var(--rs-text-muted)" }}>
                          {commit.author.name} · <code>{commit.hash.slice(0, 12)}</code>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ) : null}

            {activeTab === "pulls" ? (
              <EmptyState
                title="Pull Requests coming soon"
                description="Branch comparison and pull request reviews will be enabled in a future release."
              />
            ) : null}

            {activeTab === "settings" && isOwner ? (
              <section
                className="rs-card"
                style={{ display: "flex", flexDirection: "column", gap: 18 }}
              >
                <form
                  onSubmit={handleSaveSettings}
                  style={{ display: "flex", flexDirection: "column", gap: 14 }}
                >
                  <h2 style={{ margin: 0, fontSize: 18 }}>Repository settings</h2>

                  <div>
                    <label
                      htmlFor="settings-description"
                      style={{
                        display: "block",
                        fontSize: 13,
                        fontWeight: 600,
                        marginBottom: 6,
                      }}
                    >
                      Description
                    </label>
                    <input
                      id="settings-description"
                      type="text"
                      value={effectiveDesc}
                      onChange={(e) => setDraftDescription(e.target.value)}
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
                      htmlFor="settings-visibility"
                      style={{
                        display: "block",
                        fontSize: 13,
                        fontWeight: 600,
                        marginBottom: 6,
                      }}
                    >
                      Visibility
                    </label>
                    <select
                      id="settings-visibility"
                      value={effectiveVis}
                      onChange={(e) =>
                        setDraftVisibility(e.target.value as "public" | "private")
                      }
                      style={{
                        padding: "8px 12px",
                        borderRadius: 8,
                        border: "1px solid var(--rs-border)",
                        background: "var(--rs-bg-input)",
                        color: "var(--rs-text-primary)",
                      }}
                    >
                      <option value="public">Public</option>
                      <option value="private">Private</option>
                    </select>
                  </div>

                  <div>
                    <button
                      type="submit"
                      className="rs-btn rs-btn-primary"
                      disabled={updateRepoMutation.isPending}
                    >
                      {updateRepoMutation.isPending ? "Saving..." : "Save settings"}
                    </button>
                  </div>
                </form>

                <div
                  style={{
                    borderTop: "1px solid var(--rs-border)",
                    paddingTop: 14,
                  }}
                >
                  <h3 style={{ margin: "0 0 8px", fontSize: 16 }}>Danger zone</h3>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      className="rs-btn"
                      onClick={() => setConfirmDelete(true)}
                    >
                      Delete repository
                    </button>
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
                      <button
                        type="button"
                        className="rs-btn"
                        disabled={deleteRepoMutation.isPending}
                        onClick={handleDeleteRepository}
                      >
                        {deleteRepoMutation.isPending ? "Deleting..." : "Confirm delete"}
                      </button>
                      <button
                        type="button"
                        className="rs-btn"
                        onClick={() => setConfirmDelete(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </section>
            ) : null}
          </div>
        ) : null}
      </main>
    </>
  );
};

export default RepoDetailsPage;
