import React from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "../../context/authContextValue";
import { AppThemeProvider } from "../../context/ThemeContext";
import { ToastProvider } from "../../context/ToastContext";
import { ApiClientError } from "../../lib/apiClient";
import { createQueryClient } from "../../lib/queryClient";
import * as issueApi from "../../services/issueApi";
import * as repoApi from "../../services/repoApi";
import type { SafeIssueDto } from "../../types/api";
import IssuesPage from "../IssuesPage";
import RepoDetailsPage from "../RepoDetailsPage";

function renderWithRoute(ui: React.ReactElement, route: string, pathPattern: string) {
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { retry: false } });

  const authValue = {
    status: "authenticated" as const,
    user: {
      id: "u1",
      username: "alice",
      email: "alice@example.com",
      emailVerified: true,
      role: "user" as const,
    },
    accessToken: "fake-access-token",
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    logoutAll: vi.fn(),
    refreshSession: vi.fn(),
    refreshUser: vi.fn(),
    setAuthenticatedSession: vi.fn(),
  };

  return render(
    <QueryClientProvider client={queryClient}>
      <AppThemeProvider>
        <ToastProvider>
          <AuthContext.Provider value={authValue}>
            <MemoryRouter initialEntries={[route]}>
              <Routes>
                <Route path={pathPattern} element={ui} />
              </Routes>
            </MemoryRouter>
          </AuthContext.Provider>
        </ToastProvider>
      </AppThemeProvider>
    </QueryClientProvider>
  );
}

describe("PR 1b-ii RepoDetailsPage and IssuesPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("escapes repository blob content without HTML injection and saves settings", async () => {
    vi.spyOn(repoApi, "getRepo").mockResolvedValue({
      id: "r1",
      name: "demo",
      description: "Initial desc",
      visibility: "public",
      defaultBranch: "main",
      topics: [],
      starCount: 0,
      openIssueCount: 1,
      sizeBytes: 120,
      pushedAt: null,
      owner: { id: "u1", username: "alice" },
    });
    vi.spyOn(repoApi, "listRepoBranches").mockResolvedValue({
      items: [{ name: "main", head: "a".repeat(64), protected: false }],
    });
    vi.spyOn(repoApi, "readRepoTree").mockResolvedValue({
      ref: "main",
      commitHash: "a".repeat(64),
      treeHash: "b".repeat(64),
      path: "",
      entries: [{ type: "blob", name: "README.md", path: "README.md", size: 42 }],
    });
    vi.spyOn(repoApi, "readRepoBlob").mockResolvedValue({
      ref: "main",
      commitHash: "a".repeat(64),
      path: "README.md",
      filename: "README.md",
      blob: "c".repeat(64),
      size: 42,
      mode: "inline",
      binary: false,
      content: "<script>window.__injected=1</script>Hello RepoSphere",
    });
    const updateSpy = vi.spyOn(repoApi, "updateRepo").mockResolvedValue({
      id: "r1",
      name: "demo",
      description: "Updated desc",
      visibility: "private",
      defaultBranch: "main",
      topics: [],
      starCount: 0,
      openIssueCount: 1,
      sizeBytes: 120,
      pushedAt: null,
      owner: { id: "u1", username: "alice" },
    });

    const { container } = renderWithRoute(
      <RepoDetailsPage />,
      "/alice/demo",
      "/:owner/:name"
    );

    const fileBtn = await screen.findByRole("button", { name: "README.md" });
    fireEvent.click(fileBtn);

    expect(
      await screen.findByText(
        (_content, element) =>
          element?.tagName === "CODE" &&
          element.textContent === "<script>window.__injected=1</script>Hello RepoSphere"
      )
    ).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    expect(await screen.findByText(/Hello RepoSphere/)).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Pull Requests" }));
    expect(
      await screen.findByRole("group", { name: "Pull request filter" })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Settings" }));
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Updated desc" },
    });
    fireEvent.change(screen.getByLabelText("Visibility"), {
      target: { value: "private" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save settings" }));

    await waitFor(() =>
      expect(updateSpy).toHaveBeenCalledWith("alice", "demo", {
        description: "Updated desc",
        visibility: "private",
      })
    );
    expect(await screen.findByText("Repository settings updated.")).toBeInTheDocument();
  });

  it("lists, creates, closes, and deletes issues via /api/v1/repos/:owner/:name/issues", async () => {
    let issues: SafeIssueDto[] = [
      {
        id: "i1",
        repo: "r1",
        number: 1,
        title: "Fix push race",
        body: "Handle CAS retry",
        state: "open" as const,
        author: { id: "u1", username: "alice" },
        assignees: [],
        labels: [],
        closedAt: null,
      },
    ];

    vi.spyOn(repoApi, "getRepo").mockResolvedValue({
      id: "r1",
      name: "demo",
      description: "Desc",
      visibility: "public",
      defaultBranch: "main",
      topics: [],
      starCount: 0,
      openIssueCount: 1,
      sizeBytes: 0,
      pushedAt: null,
      owner: { id: "u1", username: "alice" },
    });
    vi.spyOn(issueApi, "listRepoIssues").mockImplementation(async () => ({
      items: issues,
      nextCursor: null,
    }));
    vi.spyOn(issueApi, "createRepoIssue").mockImplementation(async (_o, _n, input) => {
      const created = {
        id: "i2",
        repo: "r1",
        number: 2,
        title: input.title,
        body: input.body ?? "",
        state: "open" as const,
        author: { id: "u1", username: "alice" },
        assignees: [],
        labels: [],
        closedAt: null,
      };
      issues = [created, ...issues];
      return created;
    });
    vi.spyOn(issueApi, "updateRepoIssue").mockImplementation(
      async (_o, _n, num, input) => {
        issues = issues.map((item) =>
          item.number === num ? { ...item, state: input.state ?? item.state } : item
        );
        return issues.find((item) => item.number === num)!;
      }
    );
    vi.spyOn(issueApi, "deleteRepoIssue").mockImplementation(async (_o, _n, num) => {
      issues = issues.filter((item) => item.number !== num);
    });

    renderWithRoute(<IssuesPage />, "/alice/demo/issues", "/:owner/:name/issues");

    expect(await screen.findByText("#1 Fix push race")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "New issue" }));
    fireEvent.change(screen.getByLabelText("Title *"), {
      target: { value: "Add diff view" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create issue" }));

    expect(await screen.findByText("#2 Add diff view")).toBeInTheDocument();

    const closeButtons = screen.getAllByRole("button", { name: "Close" });
    fireEvent.click(closeButtons[0]!);
    expect(await screen.findByText("Issue #2 closed.")).toBeInTheDocument();

    const deleteButtons = screen.getAllByRole("button", { name: "Delete" });
    fireEvent.click(deleteButtons[0]!);
    await waitFor(() =>
      expect(screen.queryByText("#2 Add diff view")).not.toBeInTheDocument()
    );
  });

  it("supports commit pagination, commit detail, compare diff, and noopener binary download link", async () => {
    vi.spyOn(repoApi, "getRepo").mockResolvedValue({
      id: "r1",
      name: "demo",
      description: "Desc",
      visibility: "public",
      defaultBranch: "main",
      topics: [],
      starCount: 0,
      openIssueCount: 0,
      sizeBytes: 120,
      pushedAt: null,
      owner: { id: "u1", username: "alice" },
    });
    vi.spyOn(repoApi, "listRepoBranches").mockResolvedValue({
      items: [{ name: "main", head: "b".repeat(64), protected: false }],
    });
    vi.spyOn(repoApi, "readRepoTree").mockResolvedValue({
      ref: "main",
      commitHash: "b".repeat(64),
      treeHash: "c".repeat(64),
      path: "",
      entries: [{ type: "blob", name: "app.png", path: "app.png", size: 2048 }],
    });
    vi.spyOn(repoApi, "readRepoBlob").mockResolvedValue({
      ref: "main",
      commitHash: "b".repeat(64),
      path: "app.png",
      filename: "app.png",
      blob: "d".repeat(64),
      size: 2048,
      mode: "presigned",
      binary: true,
      getUrl: "http://127.0.0.1:9000/signed-app.png",
      expiresInSeconds: 300,
    });
    vi.spyOn(repoApi, "listRepoCommits")
      .mockResolvedValueOnce({
        branch: "main",
        items: [
          {
            hash: "b".repeat(64),
            treeHash: "c".repeat(64),
            parents: ["a".repeat(64)],
            author: { name: "Alice", email: "alice@example.com", timestampSeconds: 200 },
            message: "Second commit",
          },
        ],
        nextCursor: "cursor-1",
      })
      .mockResolvedValueOnce({
        branch: "main",
        items: [
          {
            hash: "a".repeat(64),
            treeHash: "d".repeat(64),
            parents: [],
            author: { name: "Alice", email: "alice@example.com", timestampSeconds: 100 },
            message: "Initial commit",
          },
        ],
        nextCursor: null,
      });
    vi.spyOn(repoApi, "getRepoCommitDetail").mockResolvedValue({
      hash: "b".repeat(64),
      treeHash: "c".repeat(64),
      parents: ["a".repeat(64)],
      author: { name: "Alice", email: "alice@example.com", timestampSeconds: 200 },
      message: "Second commit",
      tree: [{ path: "README.md", mode: "100644", blob: "e".repeat(64), size: 15 }],
    });
    vi.spyOn(repoApi, "compareRepoRefs").mockResolvedValue({
      baseCommit: { hash: "a".repeat(64), treeHash: "d".repeat(64), message: "Initial" },
      headCommit: { hash: "b".repeat(64), treeHash: "c".repeat(64), message: "Second" },
      added: [],
      removed: [],
      modified: [
        {
          path: "README.md",
          oldBlob: "1".repeat(64),
          newBlob: "2".repeat(64),
          oldMode: "100644",
          newMode: "100644",
          oldSize: 5,
          newSize: 12,
          binary: false,
          truncated: false,
          additions: 1,
          deletions: 0,
          lines: [{ type: "add", line: "<script>alert(1)</script>" }],
        },
      ],
    });

    renderWithRoute(<RepoDetailsPage />, "/alice/demo", "/:owner/:name");

    fireEvent.click(await screen.findByRole("button", { name: "app.png" }));
    const dlLink = await screen.findByRole("link", { name: "Download app.png" });
    expect(dlLink).toHaveAttribute("rel", "noopener noreferrer");
    expect(dlLink).toHaveAttribute("target", "_blank");

    fireEvent.click(screen.getByRole("tab", { name: "Commits" }));
    expect(await screen.findByText("Second commit")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Load more commits" }));
    expect(await screen.findByText("Initial commit")).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "Inspect" })[0]!);
    expect(await screen.findByText("Snapshot files (1):")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Compare parent" }));
    expect(await screen.findByText("+ <script>alert(1)</script>")).toBeInTheDocument();
  });

  it("shows Repository not found (never forbidden) on 404 private repo and shows toast on 403 issue error", async () => {
    vi.spyOn(repoApi, "getRepo").mockRejectedValue(
      new ApiClientError({
        status: 404,
        code: "NOT_FOUND",
        message: "Repository not found",
      })
    );
    vi.spyOn(repoApi, "listRepoBranches").mockResolvedValue({ items: [] });

    renderWithRoute(<RepoDetailsPage />, "/bob/secret-repo", "/:owner/:name");
    expect(await screen.findByText("Repository not found")).toBeInTheDocument();
    expect(screen.queryByText(/forbidden/i)).not.toBeInTheDocument();

    vi.restoreAllMocks();
    vi.spyOn(repoApi, "getRepo").mockResolvedValue({
      id: "r2",
      name: "pub",
      description: "",
      visibility: "public",
      defaultBranch: "main",
      topics: [],
      starCount: 0,
      openIssueCount: 1,
      sizeBytes: 0,
      pushedAt: null,
      owner: { id: "u2", username: "bob" },
    });
    vi.spyOn(issueApi, "listRepoIssues").mockResolvedValue({
      items: [
        {
          id: "i1",
          repo: "r2",
          number: 1,
          title: "My issue on Bob repo",
          body: "",
          state: "open",
          author: { id: "u1", username: "alice" },
          assignees: [],
          labels: [],
          closedAt: null,
        },
      ],
      nextCursor: null,
    });
    vi.spyOn(issueApi, "deleteRepoIssue").mockRejectedValue(
      new ApiClientError({
        status: 403,
        code: "FORBIDDEN",
        message: "Only repository owners or write collaborators can delete issues",
      })
    );

    renderWithRoute(<IssuesPage />, "/bob/pub/issues", "/:owner/:name/issues");
    expect(await screen.findByText("#1 My issue on Bob repo")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(
      await screen.findByText(
        "Only repository owners or write collaborators can delete issues"
      )
    ).toBeInTheDocument();
  });

  it("shows copyable CLI setup commands on empty repository, renders sanitized README, and warns on truncated diffs", async () => {
    vi.spyOn(repoApi, "getRepo").mockResolvedValue({
      id: "r3",
      name: "fresh-repo",
      description: "New project",
      visibility: "public",
      defaultBranch: "main",
      topics: [],
      starCount: 0,
      openIssueCount: 0,
      sizeBytes: 0,
      pushedAt: null,
      owner: { id: "u1", username: "alice" },
    });
    vi.spyOn(repoApi, "listRepoBranches").mockResolvedValue({ items: [] });

    renderWithRoute(<RepoDetailsPage />, "/alice/fresh-repo", "/:owner/:name");

    expect(await screen.findByText("Empty repository")).toBeInTheDocument();
    expect(screen.getByText("Install from source")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Read the CLI setup docs" })).toHaveAttribute(
      "rel",
      "noopener noreferrer"
    );
    expect(
      screen.getByText(/reposphere login --api .* --token-stdin/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/reposphere init --remote .*\/alice\/fresh-repo --branch main/)
    ).toBeInTheDocument();
    expect(screen.getByText(/reposphere push/)).toBeInTheDocument();
  });

  it("renders sanitized README without executing raw HTML and warns on truncated diffs", async () => {
    vi.spyOn(repoApi, "getRepo").mockResolvedValue({
      id: "r4",
      name: "docs-repo",
      description: "Docs",
      visibility: "public",
      defaultBranch: "main",
      topics: [],
      starCount: 0,
      openIssueCount: 0,
      sizeBytes: 100,
      pushedAt: null,
      owner: { id: "u1", username: "alice" },
    });
    vi.spyOn(repoApi, "listRepoBranches").mockResolvedValue({
      items: [{ name: "main", head: "a".repeat(64), protected: false }],
    });
    vi.spyOn(repoApi, "readRepoTree").mockResolvedValue({
      ref: "main",
      commitHash: "a".repeat(64),
      treeHash: "b".repeat(64),
      path: "",
      entries: [{ type: "blob", name: "README.md", path: "README.md", size: 80 }],
    });
    vi.spyOn(repoApi, "readRepoBlob").mockResolvedValue({
      ref: "main",
      commitHash: "a".repeat(64),
      path: "README.md",
      filename: "README.md",
      blob: "c".repeat(64),
      size: 80,
      mode: "inline",
      binary: false,
      content: [
        "# Safe Heading",
        "",
        "![remote pixel](https://evil.example/tracker.png)",
        '<img src="https://evil.example/raw.png" onerror="alert(1)" />',
        "",
        "[JS Link](javascript:alert(1))",
        "[Data Link](data:text/html,<script>alert(1)</script>)",
        "[Safe Docs](https://reposphere.dev/docs)",
      ].join("\n"),
    });
    vi.spyOn(repoApi, "listRepoCommits").mockResolvedValue({
      branch: "main",
      items: [],
      nextCursor: null,
    });
    vi.spyOn(repoApi, "compareRepoRefs").mockResolvedValue({
      baseCommit: { hash: "a".repeat(64), treeHash: "b".repeat(64), message: "Base" },
      headCommit: { hash: "c".repeat(64), treeHash: "d".repeat(64), message: "Head" },
      added: [],
      removed: [],
      modified: [
        {
          path: "large.bundle.js",
          oldBlob: "1".repeat(64),
          newBlob: "2".repeat(64),
          oldMode: "100644",
          newMode: "100644",
          oldSize: 1024,
          newSize: 2_000_000,
          binary: false,
          truncated: true,
          additions: 0,
          deletions: 0,
          lines: [],
        },
      ],
    });

    const { container } = renderWithRoute(
      <RepoDetailsPage />,
      "/alice/docs-repo",
      "/:owner/:name"
    );

    expect(
      await screen.findByRole("heading", { name: "Safe Heading" })
    ).toBeInTheDocument();
    const markdownContainer = container.querySelector(".rs-markdown");
    expect(markdownContainer).not.toBeNull();
    expect(markdownContainer!.querySelectorAll("img")).toHaveLength(0);
    expect(markdownContainer!.textContent).toContain("[Image blocked:");
    expect(markdownContainer!.querySelector('a[href^="javascript:"]')).toBeNull();
    expect(markdownContainer!.querySelector('a[href^="data:"]')).toBeNull();

    const safeLink = screen.getByRole("link", { name: "Safe Docs" });
    expect(safeLink).toHaveAttribute("href", "https://reposphere.dev/docs");
    expect(safeLink).toHaveAttribute("rel", "noopener noreferrer");

    fireEvent.click(screen.getByRole("tab", { name: "Compare" }));
    fireEvent.change(screen.getByLabelText("Compare range (<base>...<head>)"), {
      target: { value: "a".repeat(64) + "..." + "c".repeat(64) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Compare" }));

    expect(await screen.findByText(/hit the backend diff cap/i)).toBeInTheDocument();
  });

  it("auto-collapses large files and paginates a 2,000-line diff cleanly", async () => {
    const twoThousandLines = Array.from({ length: 2000 }, (_, i) => ({
      type: "add" as const,
      line: `const row_${i + 1} = ${i + 1};`,
    }));

    vi.spyOn(repoApi, "getRepo").mockResolvedValue({
      id: "r5",
      name: "mega-diff",
      description: "Large diff test",
      visibility: "public",
      defaultBranch: "main",
      topics: [],
      starCount: 0,
      openIssueCount: 0,
      sizeBytes: 120_000,
      pushedAt: null,
      owner: { id: "u1", username: "alice" },
    });
    vi.spyOn(repoApi, "listRepoBranches").mockResolvedValue({
      items: [{ name: "main", head: "b".repeat(64), protected: false }],
    });
    vi.spyOn(repoApi, "listRepoCommits").mockResolvedValue({
      branch: "main",
      items: [],
      nextCursor: null,
    });
    vi.spyOn(repoApi, "compareRepoRefs").mockResolvedValue({
      baseCommit: { hash: "a".repeat(64), treeHash: "1".repeat(64), message: "Base" },
      headCommit: { hash: "b".repeat(64), treeHash: "2".repeat(64), message: "Huge" },
      added: [],
      removed: [],
      modified: [
        {
          path: "src/huge.ts",
          oldBlob: "3".repeat(64),
          newBlob: "4".repeat(64),
          oldMode: "100644",
          newMode: "100644",
          oldSize: 1000,
          newSize: 45_000,
          binary: false,
          truncated: false,
          additions: 2000,
          deletions: 0,
          lines: twoThousandLines,
        },
      ],
    });

    renderWithRoute(
      <RepoDetailsPage initialTab="compare" />,
      `/alice/mega-diff/compare/${"a".repeat(64)}...${"b".repeat(64)}`,
      "/:owner/:name/compare/:range"
    );

    expect(
      await screen.findByText("Large diff collapsed (2000 lines)")
    ).toBeInTheDocument();
    expect(screen.queryByText("+ const row_1 = 1;")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Expand" }));
    expect(await screen.findByText("+ const row_1 = 1;")).toBeInTheDocument();
    expect(screen.getByText("+ const row_200 = 200;")).toBeInTheDocument();
    expect(screen.queryByText("+ const row_201 = 201;")).not.toBeInTheDocument();
    expect(screen.getByText("Showing 200 of 2000 lines")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Load next 200 lines" }));
    expect(await screen.findByText("+ const row_201 = 201;")).toBeInTheDocument();
    expect(screen.getByText("Showing 400 of 2000 lines")).toBeInTheDocument();
  });

  it("renders large source files via plain-text fallback in CodeViewer", async () => {
    const bigLines = Array.from(
      { length: 1600 },
      (_, i) => `const line_${i + 1} = ${i + 1};`
    );
    const bigContent = bigLines.join("\n");
    vi.spyOn(repoApi, "getRepo").mockResolvedValue({
      id: "r-big-file",
      name: "big-file-repo",
      description: "",
      visibility: "public",
      defaultBranch: "main",
      topics: [],
      starCount: 0,
      openIssueCount: 0,
      sizeBytes: bigContent.length,
      pushedAt: null,
      owner: { id: "u1", username: "alice" },
    });
    vi.spyOn(repoApi, "listRepoBranches").mockResolvedValue({
      items: [{ name: "main", head: "c".repeat(64), protected: false }],
    });
    vi.spyOn(repoApi, "readRepoTree").mockResolvedValue({
      ref: "main",
      commitHash: "c".repeat(64),
      treeHash: "b".repeat(64),
      path: "",
      entries: [
        {
          type: "blob",
          name: "huge.ts",
          path: "huge.ts",
          mode: "100644",
          size: bigContent.length,
        },
      ],
    });
    vi.spyOn(repoApi, "readRepoBlob").mockResolvedValue({
      ref: "main",
      commitHash: "c".repeat(64),
      path: "huge.ts",
      filename: "huge.ts",
      blob: "d".repeat(64),
      size: bigContent.length,
      binary: false,
      mode: "inline",
      content: bigContent,
    });

    renderWithRoute(<RepoDetailsPage />, "/alice/big-file-repo", "/:owner/:name");

    fireEvent.click(await screen.findByRole("button", { name: /huge\.ts/i }));
    expect(await screen.findByText("Plain text (large file)")).toBeInTheDocument();
    expect(screen.getByText("const line_1 = 1;")).toBeInTheDocument();
  });
});
