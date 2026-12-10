import React from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "../../context/authContextValue";
import { AppThemeProvider } from "../../context/ThemeContext";
import { ToastProvider } from "../../context/ToastContext";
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
      await screen.findByText("<script>window.__injected=1</script>Hello RepoSphere")
    ).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Pull Requests" }));
    expect(screen.getByText("Pull Requests coming soon")).toBeInTheDocument();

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
});
