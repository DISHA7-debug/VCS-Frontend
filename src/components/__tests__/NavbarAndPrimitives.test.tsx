import { describe, expect, it, vi } from "vitest";
import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Navbar from "../Navbar";
import { AppShell } from "../AppShell";
import { Badge, Button, Input, Modal } from "../ui/Primitives";
import { BrandLockup } from "../ui/BrandLockup";
import { NotFoundState, SkeletonCard } from "../ui/StateViews";
import { AuthContext } from "../../context/authContextValue";
import { ThemeContext } from "../../context/themeContextValue";
import { ToastProvider } from "../../context/ToastContext";
import { createQueryClient } from "../../lib/queryClient";

function renderWithShell(
  ui: React.ReactElement,
  theme: "dark" | "light" = "dark",
  anonymous = false
) {
  const toggleTheme = vi.fn();
  const logout = vi.fn().mockResolvedValue(undefined);

  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={["/"]}>
        <ThemeContext.Provider value={{ theme, setTheme: vi.fn(), toggleTheme }}>
          <ToastProvider>
            <AuthContext.Provider
              value={{
                user: anonymous
                  ? null
                  : {
                      id: "u1",
                      username: "alice",
                      email: "alice@example.com",
                      emailVerified: true,
                      role: "user",
                      avatarUrl: undefined,
                      bio: "",
                      createdAt: "2026-01-01T00:00:00.000Z",
                    },
                status: anonymous ? "unauthenticated" : "authenticated",
                login: vi.fn(),
                register: vi.fn(),
                logout,
                logoutAll: vi.fn(),
                refreshUser: vi.fn(),
              }}
            >
              {ui}
            </AuthContext.Provider>
          </ToastProvider>
        </ThemeContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>
  );

  return { toggleTheme, logout };
}

describe("Navbar, AppShell, BrandLockup, and shared UI primitives", () => {
  it("renders public Navbar anonymous links (Explore, Sign in, Get started)", () => {
    renderWithShell(<Navbar />, "dark", true);
    expect(screen.getByRole("link", { name: "Explore" })).toHaveAttribute(
      "href",
      "/explore"
    );
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/login"
    );
    expect(screen.getByRole("link", { name: "Get started" })).toHaveAttribute(
      "href",
      "/register"
    );
  });

  it("renders authenticated Navbar links and toggles the accessible mobile menu with Escape", () => {
    renderWithShell(<Navbar />);

    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Explore" })).toHaveAttribute(
      "href",
      "/explore"
    );
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute(
      "href",
      "/settings"
    );

    const hamburger = screen.getByRole("button", {
      name: /open navigation menu/i,
      hidden: true,
    });
    expect(hamburger).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(hamburger);
    expect(hamburger).toHaveAttribute("aria-expanded", "true");
    const mobileNav = document.getElementById("rs-mobile-nav");
    expect(mobileNav).toBeInTheDocument();
    expect(mobileNav).toHaveAttribute("aria-label", "Mobile navigation");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(hamburger).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("rs-mobile-nav")).not.toBeInTheDocument();
  });

  it("renders AppShell with collapsed sidebar tooltips, accessible icon buttons, search dialog, and excludes /styleguide", () => {
    renderWithShell(
      <AppShell>
        <div>Workspace body</div>
      </AppShell>
    );

    const dashboardLink = screen.getByRole("link", { name: /dashboard/i });
    const reposLink = screen.getByRole("link", { name: /repositories/i });
    const issuesLink = screen.getByRole("link", { name: /issues/i });
    const exploreLink = screen.getByRole("link", { name: /explore/i });
    const settingsLink = screen.getByRole("link", { name: /settings/i });

    expect(dashboardLink).toHaveAttribute("href", "/");
    expect(reposLink).toHaveAttribute("href", "/new");
    expect(issuesLink).toHaveAttribute("href", "/issues");
    expect(exploreLink).toHaveAttribute("href", "/explore");
    expect(settingsLink).toHaveAttribute("href", "/settings");
    expect(screen.queryByRole("link", { name: /styleguide/i })).not.toBeInTheDocument();

    // Collapsed sidebar preserves tooltip titles and accessible names
    const collapseBtn = screen.getByRole("button", { name: /collapse sidebar/i });
    expect(collapseBtn).toHaveAccessibleName("Collapse sidebar");
    fireEvent.click(collapseBtn);
    const expandBtn = screen.getByRole("button", { name: /expand sidebar/i });
    expect(expandBtn).toHaveAttribute("aria-expanded", "false");
    expect(expandBtn).toHaveAttribute("title", "Expand sidebar");

    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "title",
      "Dashboard"
    );
    expect(screen.getByRole("link", { name: "Repositories" })).toHaveAttribute(
      "title",
      "Repositories"
    );
    expect(screen.getByRole("link", { name: "Issues" })).toHaveAttribute(
      "title",
      "Issues"
    );
    expect(screen.getByRole("link", { name: "Explore" })).toHaveAttribute(
      "title",
      "Explore"
    );
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute(
      "title",
      "Settings"
    );

    // Ctrl+K search trigger opens the accessible Command Palette
    const searchBtn = screen.getByRole("button", { name: /open command palette/i });
    fireEvent.click(searchBtn);
    expect(screen.getByRole("dialog", { name: /command palette/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close dialog" })).toHaveAccessibleName(
      "Close dialog"
    );

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const userMenuBtn = screen.getByRole("button", { name: /@alice/i });
    fireEvent.click(userMenuBtn);
    expect(screen.getByRole("menu")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("renders BrandLockup variants and accessible status/diff labels alongside color", () => {
    const onClose = vi.fn();
    render(
      <div>
        <BrandLockup variant="color" />
        <BrandLockup variant="mono-white" showClearSpaceGuide />
        <BrandLockup variant="mono-black" />
        <Button variant="primary">Save</Button>
        <Badge variant="success">+12 added</Badge>
        <Badge variant="danger">-4 removed</Badge>
        <Badge variant="info">Public</Badge>
        <Input label="Repository name" error="Name is required" />
        <SkeletonCard rows={2} label="Loading repository" />
        <NotFoundState title="Repo missing" />
        <Modal open title="Create PAT" onClose={onClose}>
          <p>Token details</p>
        </Modal>
      </div>
    );

    expect(screen.getAllByText("RepoSphere")).toHaveLength(3);
    expect(screen.getByText("+12 added")).toHaveTextContent("+");
    expect(screen.getByText("-4 removed")).toHaveTextContent("-");
    expect(screen.getByText("Public")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toHaveClass("rs-btn-primary");
    expect(screen.getByLabelText("Repository name")).toHaveAttribute(
      "aria-invalid",
      "true"
    );
    expect(
      screen.getByRole("status", { name: "Loading repository" })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close dialog" })).toHaveAccessibleName(
      "Close dialog"
    );

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
