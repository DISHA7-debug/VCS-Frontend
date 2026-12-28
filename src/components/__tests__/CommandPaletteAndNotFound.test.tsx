import React from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "../AppShell";
import { EmptyIllustration, type EmptyIllustrationKind } from "../ui/EmptyIllustrations";
import { NotFoundPage } from "../../pages/NotFoundPage";
import { AuthContext } from "../../context/authContextValue";
import { ThemeContext } from "../../context/themeContextValue";
import { ToastProvider } from "../../context/ToastContext";
import { createQueryClient } from "../../lib/queryClient";
import * as repoApi from "../../services/repoApi";
import * as userApi from "../../services/userApi";

function renderApp(initialEntries: string[] = ["/"]) {
  const toggleTheme = vi.fn();
  const logout = vi.fn().mockResolvedValue(undefined);
  const queryClient = createQueryClient();

  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <ThemeContext.Provider value={{ theme: "dark", setTheme: vi.fn(), toggleTheme }}>
          <ToastProvider>
            <AuthContext.Provider
              value={{
                user: {
                  id: "u1",
                  username: "alice",
                  email: "alice@example.com",
                  emailVerified: true,
                  role: "user",
                  createdAt: "2026-01-01T00:00:00.000Z",
                },
                status: "authenticated",
                login: vi.fn(),
                register: vi.fn(),
                logout,
                logoutAll: vi.fn(),
                refreshUser: vi.fn(),
              }}
            >
              <Routes>
                <Route
                  path="/"
                  element={
                    <AppShell>
                      <h1>Workspace Home</h1>
                    </AppShell>
                  }
                />
                <Route path="/alice/core-hash" element={<h1>Core Hash Repo</h1>} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </AuthContext.Provider>
          </ToastProvider>
        </ThemeContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>
  );

  return { toggleTheme, logout };
}

describe("PR 3E: Command Palette, 404 Page, and Isometric Empty Illustrations", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("opens Command Palette with Ctrl+K, queries real repos, supports scope tabs & keyboard navigation", async () => {
    vi.spyOn(userApi, "listUserRepos").mockResolvedValue({
      items: [
        {
          id: "r1",
          name: "core-hash",
          description: "SHA-256 content store",
          visibility: "private",
          defaultBranch: "main",
          topics: [],
          starCount: 0,
          openIssueCount: 0,
          sizeBytes: 120,
          pushedAt: null,
          owner: { id: "u1", username: "alice" },
        },
      ],
      nextCursor: null,
    });
    vi.spyOn(repoApi, "listPublicRepos").mockResolvedValue({
      items: [
        {
          id: "r2",
          name: "amber-kit",
          description: "Public UI tokens",
          visibility: "public",
          defaultBranch: "main",
          topics: [],
          starCount: 0,
          openIssueCount: 0,
          sizeBytes: 256,
          pushedAt: null,
          owner: { id: "u2", username: "demo" },
        },
      ],
      nextCursor: null,
    });

    const { toggleTheme } = renderApp(["/"]);

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(
      await screen.findByRole("dialog", { name: "Command palette" })
    ).toBeInTheDocument();

    const combobox = screen.getByRole("combobox", {
      name: "Search repositories or run an action",
    });
    expect(combobox).toHaveFocus();

    // Wait for real repositories to appear and verify both own & public are listed
    expect(await screen.findByText("alice/core-hash")).toBeInTheDocument();
    expect(screen.getByText("demo/amber-kit")).toBeInTheDocument();

    // Switch scope to Actions and trigger theme toggle via Enter
    fireEvent.click(screen.getByRole("tab", { name: "Actions" }));
    fireEvent.change(combobox, { target: { value: "light" } });
    fireEvent.keyDown(combobox, { key: "Enter" });
    expect(toggleTheme).toHaveBeenCalledTimes(1);

    // Reopen with Ctrl+K, switch to Repositories, filter and select alice/core-hash via keyboard
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const reopenedBox = await screen.findByRole("combobox", {
      name: "Search repositories or run an action",
    });
    fireEvent.click(screen.getByRole("tab", { name: "Repositories" }));
    fireEvent.change(reopenedBox, { target: { value: "core-hash" } });
    fireEvent.keyDown(reopenedBox, { key: "Enter" });

    expect(await screen.findByText("Core Hash Repo")).toBeInTheDocument();
  });

  it("renders dedicated 404 NotFoundPage with large numeral and Home + Explore actions", () => {
    renderApp(["/unknown/deep/missing/route"]);
    const main = screen.getByRole("main");
    expect(within(main).getByText("404")).toBeInTheDocument();
    expect(within(main).getByText("Page not found")).toBeInTheDocument();
    expect(within(main).getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(within(main).getByRole("link", { name: "Explore" })).toHaveAttribute(
      "href",
      "/explore"
    );
  });

  it("renders all seven isometric SVG empty/404 illustrations with single amber focal dot", () => {
    const kinds: EmptyIllustrationKind[] = [
      "no-repos",
      "empty-repo",
      "no-issues",
      "no-search",
      "no-tokens",
      "no-activity",
      "not-found",
    ];
    for (const kind of kinds) {
      const { container } = render(<EmptyIllustration kind={kind} />);
      const svg = container.querySelector("svg");
      expect(svg).toBeInTheDocument();
      const amberDot = svg?.querySelector('circle[fill="#F5A524"]');
      expect(amberDot).toBeInTheDocument();
    }
  });
});
