import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Navbar from "../Navbar";
import { Badge, Button, Input, Modal } from "../ui/Primitives";
import { NotFoundState, SkeletonCard } from "../ui/StateViews";
import { AuthContext } from "../../context/authContextValue";
import { ThemeContext } from "../../context/themeContextValue";

function renderNavbar(theme: "dark" | "light" = "dark") {
  const toggleTheme = vi.fn();
  const logout = vi.fn().mockResolvedValue(undefined);

  render(
    <MemoryRouter initialEntries={["/"]}>
      <ThemeContext.Provider value={{ theme, setTheme: vi.fn(), toggleTheme }}>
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
          <Navbar />
        </AuthContext.Provider>
      </ThemeContext.Provider>
    </MemoryRouter>
  );

  return { toggleTheme, logout };
}

describe("Navbar and shared UI primitives", () => {
  it("renders primary navigation links and toggles the accessible mobile menu with Escape", () => {
    renderNavbar("dark");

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
