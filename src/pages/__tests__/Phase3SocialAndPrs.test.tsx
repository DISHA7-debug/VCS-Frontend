import React from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "../../components/AppShell";
import { AuthContext } from "../../context/authContextValue";
import { ThemeContext } from "../../context/themeContextValue";
import { ToastProvider } from "../../context/ToastContext";
import { createQueryClient } from "../../lib/queryClient";
import * as issueApi from "../../services/issueApi";
import * as notificationApi from "../../services/notificationApi";
import * as pullApi from "../../services/pullApi";
import * as repoApi from "../../services/repoApi";
import * as userApi from "../../services/userApi";
import IssuesPage from "../IssuesPage";
import ProfilePage from "../ProfilePage";
import RepoDetailsPage from "../RepoDetailsPage";

function renderWithAuth(
  ui: React.ReactElement,
  route = "/alice/demo",
  path = "/:owner/:name",
  viewer = { id: "u1", username: "alice" }
) {
  const queryClient = createQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <ThemeContext.Provider
          value={{ theme: "dark", setTheme: vi.fn(), toggleTheme: vi.fn() }}
        >
          <ToastProvider>
            <AuthContext.Provider
              value={{
                user: {
                  id: viewer.id,
                  username: viewer.username,
                  email: `${viewer.username}@example.com`,
                  emailVerified: true,
                  role: "user",
                  createdAt: "2026-01-01T00:00:00.000Z",
                },
                status: "authenticated",
                login: vi.fn(),
                register: vi.fn(),
                logout: vi.fn(),
                logoutAll: vi.fn(),
                refreshUser: vi.fn(),
              }}
            >
              <Routes>
                <Route path={path} element={ui} />
              </Routes>
            </AuthContext.Provider>
          </ToastProvider>
        </ThemeContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("Phase 3 Frontend integration: Stars, Follows, Collaborators, Comments, Pull Requests, Notifications", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("toggles repository star, manages collaborators, and merges a fast-forward pull request", async () => {
    vi.spyOn(repoApi, "getRepo").mockResolvedValue({
      id: "r1",
      name: "demo",
      description: "Demo repo",
      visibility: "public",
      defaultBranch: "main",
      topics: [],
      starCount: 1,
      openIssueCount: 0,
      sizeBytes: 100,
      pushedAt: null,
      owner: { id: "u1", username: "alice" },
    });
    vi.spyOn(repoApi, "listRepoBranches").mockResolvedValue({
      items: [
        { name: "main", head: "a".repeat(64), protected: false },
        { name: "feat-ui", head: "b".repeat(64), protected: false },
      ],
    });
    vi.spyOn(repoApi, "readRepoTree").mockResolvedValue({
      ref: "main",
      commitHash: "a".repeat(64),
      treeHash: "c".repeat(64),
      path: "",
      entries: [],
    });
    vi.spyOn(repoApi, "getRepoStar").mockResolvedValue({
      starred: false,
      starCount: 1,
    });
    const starSpy = vi
      .spyOn(repoApi, "starRepo")
      .mockResolvedValue({ starred: true, starCount: 2 });
    vi.spyOn(repoApi, "listRepoCollaborators").mockResolvedValue([
      { userId: "u2", username: "bob", role: "write" },
    ]);
    const upsertCollabSpy = vi
      .spyOn(repoApi, "upsertRepoCollaborator")
      .mockResolvedValue([
        { userId: "u2", username: "bob", role: "write" },
        { userId: "u3", username: "carol", role: "read" },
      ]);
    vi.spyOn(pullApi, "listPullRequests").mockResolvedValue({
      items: [
        {
          id: "pr1",
          repo: "r1",
          number: 1,
          title: "Add feature UI",
          body: "Ready for merge",
          state: "open",
          sourceBranch: "feat-ui",
          targetBranch: "main",
          headHash: "b".repeat(64),
          baseHash: "a".repeat(64),
          author: { id: "u2", username: "bob" },
          mergedBy: null,
          mergedAt: null,
          closedAt: null,
          createdAt: "2026-12-20T00:00:00.000Z",
        },
      ],
      nextCursor: null,
    });
    vi.spyOn(pullApi, "getPullRequest").mockResolvedValue({
      pullRequest: {
        id: "pr1",
        repo: "r1",
        number: 1,
        title: "Add feature UI",
        body: "Ready for merge",
        state: "open",
        sourceBranch: "feat-ui",
        targetBranch: "main",
        headHash: "b".repeat(64),
        baseHash: "a".repeat(64),
        author: { id: "u2", username: "bob" },
        mergedBy: null,
        mergedAt: null,
        closedAt: null,
      },
      fastForwardable: true,
    });
    const mergeSpy = vi.spyOn(pullApi, "mergePullRequest").mockResolvedValue({
      id: "pr1",
      repo: "r1",
      number: 1,
      title: "Add feature UI",
      body: "Ready for merge",
      state: "merged",
      sourceBranch: "feat-ui",
      targetBranch: "main",
      headHash: "b".repeat(64),
      baseHash: "a".repeat(64),
      author: { id: "u2", username: "bob" },
      mergedBy: { id: "u1", username: "alice" },
      mergedAt: "2026-12-20T00:01:00.000Z",
      closedAt: null,
    });

    renderWithAuth(<RepoDetailsPage />);

    const starBtn = await screen.findByRole("button", { name: /Star \(1\)/i });
    fireEvent.click(starBtn);
    await waitFor(() => expect(starSpy).toHaveBeenCalledWith("alice", "demo"));

    // Pull Requests tab & Fast-forward merge
    fireEvent.click(screen.getByRole("tab", { name: "Pull Requests" }));
    expect(await screen.findByText("Add feature UI")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Inspect" }));
    expect(await screen.findByText("Fast-forward ready")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fast-forward merge" }));
    await waitFor(() => expect(mergeSpy).toHaveBeenCalledWith("alice", "demo", 1));

    // Settings tab Collaborators management
    fireEvent.click(screen.getByRole("tab", { name: "Settings" }));
    expect(await screen.findByText("@bob")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "carol" } });
    fireEvent.click(screen.getByRole("button", { name: "Add / Update" }));
    await waitFor(() =>
      expect(upsertCollabSpy).toHaveBeenCalledWith("alice", "demo", "carol", "read")
    );
  });

  it("supports posting comments on issues, following another user, and marking notifications read", async () => {
    vi.spyOn(notificationApi, "listNotifications").mockResolvedValue({
      items: [
        {
          id: "n1",
          type: "repo.starred",
          title: "Starred repository demo",
          link: "/alice/demo",
          actor: { id: "u2", username: "bob" },
          readAt: null,
          createdAt: "2026-12-28T00:00:00.000Z",
        },
      ],
      nextCursor: null,
      unreadCount: 1,
    });
    const markAllSpy = vi
      .spyOn(notificationApi, "markAllNotificationsRead")
      .mockResolvedValue({ updatedCount: 1 });

    // NotificationBell inside AppShell
    renderWithAuth(
      <AppShell>
        <div>Body</div>
      </AppShell>,
      "/",
      "/"
    );
    const bell = await screen.findByRole("button", {
      name: /Notifications \(1 unread\)/i,
    });
    fireEvent.click(bell);
    expect(await screen.findByText(/Starred repository demo/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mark all read" }));
    await waitFor(() => expect(markAllSpy).toHaveBeenCalled());

    // Issue comments
    vi.spyOn(repoApi, "getRepo").mockResolvedValue({
      id: "r1",
      name: "demo",
      description: "",
      visibility: "public",
      defaultBranch: "main",
      topics: [],
      starCount: 0,
      openIssueCount: 1,
      sizeBytes: 0,
      pushedAt: null,
      owner: { id: "u1", username: "alice" },
    });
    vi.spyOn(issueApi, "listRepoIssues").mockResolvedValue({
      items: [
        {
          id: "i1",
          repo: "r1",
          number: 1,
          title: "Bug report",
          body: "Details",
          state: "open",
          author: { id: "u2", username: "bob" },
          assignees: [],
          labels: ["bug"],
          closedAt: null,
        },
      ],
      nextCursor: null,
    });
    vi.spyOn(issueApi, "listIssueComments").mockResolvedValue({
      items: [],
      nextCursor: null,
    });
    const commentSpy = vi.spyOn(issueApi, "createIssueComment").mockResolvedValue({
      id: "c1",
      issue: "i1",
      repo: "r1",
      author: { id: "u1", username: "alice" },
      body: "Investigating now",
    });

    renderWithAuth(<IssuesPage />, "/alice/demo/issues", "/:owner/:name/issues");
    expect(await screen.findByText("#1 Bug report")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Comments" }));
    fireEvent.change(await screen.findByLabelText("Add a comment"), {
      target: { value: "Investigating now" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Comment" }));
    await waitFor(() =>
      expect(commentSpy).toHaveBeenCalledWith("alice", "demo", 1, "Investigating now")
    );

    // Follow button on another developer's profile
    vi.spyOn(userApi, "getPublicUser").mockResolvedValue({
      id: "u2",
      username: "bob",
      emailVerified: true,
      role: "user",
      bio: "Maintainer",
      counts: { followers: 0, following: 1, repos: 0, storageBytes: 0 },
    });
    vi.spyOn(userApi, "getUserFollow").mockResolvedValue({
      following: false,
      followersCount: 0,
      followingCount: 1,
    });
    vi.spyOn(userApi, "listUserRepos").mockResolvedValue({ items: [], nextCursor: null });
    vi.spyOn(userApi, "getUserActivity").mockResolvedValue({
      from: "2026-01-01",
      to: "2026-12-28",
      totalCommits: 0,
      items: [],
    });
    const followSpy = vi
      .spyOn(userApi, "followUser")
      .mockResolvedValue({ following: true, followersCount: 1 });

    renderWithAuth(<ProfilePage />, "/bob", "/:username", {
      id: "u1",
      username: "alice",
    });
    const followBtn = await screen.findByRole("button", { name: "Follow" });
    fireEvent.click(followBtn);
    await waitFor(() => expect(followSpy).toHaveBeenCalledWith("bob"));
  });
});
