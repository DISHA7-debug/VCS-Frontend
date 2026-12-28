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
import * as repoApi from "../../services/repoApi";
import * as userApi from "../../services/userApi";
import CreateRepoPage from "../CreateRepoPage";
import DashboardPage from "../DashboardPage";
import ProfilePage from "../ProfilePage";

function renderWithProviders(ui: React.ReactElement, initialEntries: string[] = ["/"]) {
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({
    queries: { retry: false },
  });
  const authValue = {
    status: "authenticated" as const,
    user: {
      id: "u1",
      username: "alice",
      email: "alice@example.com",
      emailVerified: true,
      role: "user" as const,
      counts: { followers: 0, following: 0, repos: 2, storageBytes: 180 },
      storageQuotaBytes: 500 * 1024 * 1024,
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
            <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
          </AuthContext.Provider>
        </ToastProvider>
      </AppThemeProvider>
    </QueryClientProvider>
  );
}

describe("PR 1b-i migrated pages", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders DashboardPage with error retry recovery and repository filtering", async () => {
    let callCount = 0;
    vi.spyOn(userApi, "listUserRepos").mockImplementation(async () => {
      callCount += 1;
      if (callCount === 1) {
        throw new ApiClientError({
          status: 500,
          code: "INTERNAL_ERROR",
          message: "Backend temporarily unavailable",
        });
      }
      return {
        items: [
          {
            id: "r1",
            name: "engine",
            description: "Core engine",
            visibility: "private",
            defaultBranch: "main",
            topics: [],
            starCount: 0,
            openIssueCount: 2,
            sizeBytes: 120,
            pushedAt: null,
            owner: { id: "u1", username: "alice" },
          },
          {
            id: "r2",
            name: "cli-tools",
            description: "CLI helper",
            visibility: "public",
            defaultBranch: "main",
            topics: [],
            starCount: 0,
            openIssueCount: 0,
            sizeBytes: 60,
            pushedAt: null,
            owner: { id: "u1", username: "alice" },
          },
        ],
        nextCursor: null,
      };
    });
    vi.spyOn(repoApi, "listPublicRepos").mockResolvedValue({
      items: [],
      nextCursor: null,
    });
    vi.spyOn(userApi, "getMeProfile").mockResolvedValue({
      id: "u1",
      username: "alice",
      email: "alice@example.com",
      emailVerified: true,
      role: "user",
      counts: { followers: 0, following: 0, repos: 2, storageBytes: 180 },
      storageQuotaBytes: 500 * 1024 * 1024,
    });

    renderWithProviders(<DashboardPage />);

    expect(
      await screen.findByText("Backend temporarily unavailable")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect((await screen.findAllByText("alice/engine")).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("alice/cli-tools")).toBeInTheDocument();
    expect(screen.getByText("180 B / 500.0 MB")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Filter your repositories"), {
      target: { value: "cli" },
    });
    expect(screen.queryByText("alice/engine")).not.toBeInTheDocument();
    expect(screen.getAllByText("alice/cli-tools").length).toBeGreaterThanOrEqual(1);
  });

  it("submits CreateRepoPage without alert() and shows toast on validation error", async () => {
    const createSpy = vi.spyOn(repoApi, "createRepo").mockResolvedValue({
      id: "r99",
      name: "new-docs",
      description: "Notes",
      visibility: "private",
      defaultBranch: "main",
      topics: [],
      starCount: 0,
      openIssueCount: 0,
      sizeBytes: 0,
      pushedAt: null,
      owner: { id: "u1", username: "alice" },
    });

    renderWithProviders(
      <Routes>
        <Route path="/new" element={<CreateRepoPage />} />
        <Route path="/alice/new-docs" element={<h1>Repo Landed</h1>} />
      </Routes>,
      ["/new"]
    );

    fireEvent.click(screen.getByRole("button", { name: "Create repository" }));
    expect(await screen.findAllByText("Repository name is required.")).toHaveLength(2);

    fireEvent.change(screen.getByLabelText("Repository name *"), {
      target: { value: "new-docs" },
    });
    fireEvent.change(screen.getByLabelText("Description (optional)"), {
      target: { value: "Notes" },
    });
    fireEvent.click(screen.getByLabelText(/Private/));
    fireEvent.click(screen.getByRole("button", { name: "Create repository" }));

    await waitFor(() =>
      expect(createSpy).toHaveBeenCalledWith({
        name: "new-docs",
        description: "Notes",
        visibility: "private",
      })
    );

    expect(await screen.findByText("Repo Landed")).toBeInTheDocument();
  });

  it("renders ProfilePage with real activity data and follower/following counts", async () => {
    vi.spyOn(userApi, "getPublicUser").mockResolvedValue({
      id: "u1",
      username: "alice",
      emailVerified: true,
      role: "user",
      bio: "Systems builder",
      counts: { followers: 3, following: 2, repos: 1, storageBytes: 0 },
      createdAt: "2026-01-15T00:00:00.000Z",
    });
    vi.spyOn(userApi, "getUserFollow").mockResolvedValue({
      following: false,
      followersCount: 3,
      followingCount: 2,
    });
    vi.spyOn(userApi, "listUserRepos").mockResolvedValue({
      items: [
        {
          id: "r1",
          name: "alpha",
          description: "Public lib",
          visibility: "public",
          defaultBranch: "main",
          topics: [],
          starCount: 0,
          openIssueCount: 0,
          sizeBytes: 0,
          pushedAt: null,
          owner: { id: "u1", username: "alice" },
        },
      ],
      nextCursor: null,
    });
    vi.spyOn(userApi, "getUserActivity").mockResolvedValue({
      from: "2026-01-01",
      to: "2026-12-10",
      totalCommits: 14,
      items: [{ date: "2026-12-09", count: 5 }],
    });

    renderWithProviders(
      <Routes>
        <Route path="/:username" element={<ProfilePage />} />
      </Routes>,
      ["/alice"]
    );

    expect(await screen.findByText("@alice")).toBeInTheDocument();
    expect(screen.getByText("14 commits in window")).toBeInTheDocument();
    expect(screen.getByText("alpha")).toBeInTheDocument();
    expect(await screen.findByText("3 Followers")).toBeInTheDocument();
    expect(screen.getByText("2 Following")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Edit profile in Settings" })
    ).toBeInTheDocument();
  });
});
