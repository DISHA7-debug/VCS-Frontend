import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Navbar from "../Navbar";
import { AppShell } from "../AppShell";
import { Badge, Button, Input, Modal } from "../ui/Primitives";
import { NotFoundState, SkeletonCard } from "../ui/StateViews";
import { AuthContext } from "../../context/authContextValue";
import { ThemeContext } from "../../context/themeContextValue";
import { ToastProvider } from "../../context/ToastContext";

function renderWithShell(ui: React.ReactElement, theme: "dark" | "light" = "dark") {
  const toggleTheme = vi.fn();
  const logout = vi.fn().mockResolvedValue(undefined);

  render(
    <MemoryRouter initialEntries={["/"]}>
      <ThemeContext.Provider value={{ theme, setTheme: vi.fn(), toggleTheme }}>
        <ToastProvider>
          <AuthContext.Provider
            value={{
              user: {
                id: "u1",
                username: "alice",
                email: "alice@example.com",
                emailVerified: true,
                role: "user",
                avatarUrl: undefined,
                bio: "",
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
            {ui}
          </AuthContext.Provider>
        </ToastProvider>
      </ThemeContext.Provider>
    </MemoryRouter>
  );

  return { toggleTheme, logout };
}

describe("Navbar, AppShell, and shared UI primitives", () => {
  it("renders public Navbar links and toggles the accessible mobile menu with Escape", () => {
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

  it("renders signed-in AppShell with collapsible sidebar, user menu, and excludes /styleguide", () => {
    renderWithShell(
      <AppShell>
        <div>Workspace body</div>
      </AppShell>
    );

    expect(screen.getByRole("link", { name: /dashboard/i })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: /repositories/i })).toHaveAttribute(
      "href",
      "/new"
    );
    expect(screen.getByRole("link", { name: /issues/i })).toHaveAttribute(
      "href",
      "/issues"
    );
    expect(screen.getByRole("link", { name: /explore/i })).toHaveAttribute(
      "href",
      "/explore"
    );
    expect(screen.getByRole("link", { name: /settings/i })).toHaveAttribute(
      "href",
      "/settings"
    );
    expect(screen.queryByRole("link", { name: /styleguide/i })).not.toBeInTheDocument();

    const collapseBtn = screen.getByRole("button", { name: /collapse sidebar/i });
    expect(collapseBtn).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(collapseBtn);
    expect(screen.getByRole("button", { name: /expand sidebar/i })).toHaveAttribute(
      "aria-expanded",
      "false"
    );

    const userMenuBtn = screen.getByRole("button", { name: /@alice/i });
    expect(userMenuBtn).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(userMenuBtn);
    expect(userMenuBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menu")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("renders UI primitives, handles Modal Escape key, and shows StateViews", () => {
    const onClose = vi.fn();
    render(
      <div>
        <Button variant="primary">Save</Button>
        <Badge variant="success">Verified</Badge>
        <Input label="Repository name" error="Name is required" />
        <SkeletonCard rows={2} label="Loading repository" />
        <NotFoundState title="Repo missing" />
        <Modal open title="Create PAT" onClose={onClose}>
          <p>Token details</p>
        </Modal>
      </div>
    );

    expect(screen.getByRole("button", { name: "Save" })).toHaveClass("rs-btn-primary");
    expect(screen.getByText("Verified")).toHaveClass("rs-badge-success");
    expect(screen.getByLabelText("Repository name")).toHaveAttribute(
      "aria-invalid",
      "true"
    );
    expect(
      screen.getByRole("status", { name: "Loading repository" })
    ).toBeInTheDocument();
    expect(screen.getByText("Repo missing")).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Create PAT" })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
