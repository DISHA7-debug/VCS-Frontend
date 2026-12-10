import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import brandLogo from "../assets/brand-logo.svg";
import { useAuth } from "../hooks/useAuth";
import { useAppTheme } from "../hooks/useTheme";
import { useToast } from "../hooks/useToast";
import { Button } from "./ui/Primitives";
import "./appShell.css";

interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  end?: boolean;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useAppTheme();
  const toast = useToast();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const mobileToggleRef = useRef<HTMLButtonElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  const profilePath = user?.username ? `/${user.username}` : "/profile";

  const navItems: NavItem[] = [
    { to: "/", label: "Dashboard", shortLabel: "DB", end: true },
    { to: "/new", label: "Repositories", shortLabel: "RP" },
    { to: "/issues", label: "Issues", shortLabel: "IS" },
    { to: "/explore", label: "Explore", shortLabel: "EX" },
    { to: "/settings", label: "Settings", shortLabel: "ST" },
  ];

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (mobileOpen) {
          setMobileOpen(false);
          mobileToggleRef.current?.focus();
        }
        if (userMenuOpen) {
          setUserMenuOpen(false);
        }
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [mobileOpen, userMenuOpen]);

  const handleLogout = async () => {
    setMobileOpen(false);
    setUserMenuOpen(false);
    await logout();
    navigate("/login");
  };

  const handleSearchClick = () => {
    toast.info("Command palette (Ctrl/Cmd+K) ships in PR 3E.");
  };

  const closeMobile = () => setMobileOpen(false);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? "rs-side-link rs-side-link-active" : "rs-side-link";

  return (
    <div className={`rs-shell ${collapsed ? "rs-shell-collapsed" : ""}`}>
      <a href="#main-content" className="rs-skip-link">
        Skip to content
      </a>

      <aside className="rs-sidebar" aria-label="Workspace sidebar">
        <div className="rs-sidebar-header">
          <Link to="/" className="rs-sidebar-brand">
            <img src={brandLogo} alt="RepoSphere" className="rs-brand-mark" />
            {!collapsed ? <span className="rs-brand-name">RepoSphere</span> : null}
          </Link>
          <button
            type="button"
            className="rs-icon-btn rs-collapse-btn"
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed((prev) => !prev)}
          >
            {collapsed ? "→" : "←"}
          </button>
        </div>

        <nav className="rs-sidebar-nav" aria-label="Primary sidebar navigation">
          {!collapsed ? (
            <div className="rs-mono-label rs-sidebar-section">Workspace</div>
          ) : null}
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={linkClass}
              title={collapsed ? item.label : undefined}
            >
              <span className="rs-side-glyph" aria-hidden="true">
                {item.shortLabel}
              </span>
              {!collapsed ? <span>{item.label}</span> : null}
            </NavLink>
          ))}
        </nav>

        <div className="rs-sidebar-footer">
          <Link to={profilePath} className="rs-side-link" title="Your profile">
            <span className="rs-side-glyph" aria-hidden="true">
              @
            </span>
            {!collapsed ? <span>{user?.username ?? "Account"}</span> : null}
          </Link>
        </div>
      </aside>

      <div className="rs-shell-main">
        <header className="rs-topbar">
          <div className="rs-topbar-left">
            <button
              ref={mobileToggleRef}
              type="button"
              className="rs-icon-btn rs-mobile-menu-btn"
              aria-expanded={mobileOpen}
              aria-controls="rs-mobile-sidebar"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? "✕" : "☰"}
            </button>

            <Link to="/" className="rs-mobile-brand">
              <img src={brandLogo} alt="RepoSphere" className="rs-brand-mark" />
              <span className="rs-brand-name">RepoSphere</span>
            </Link>

            <button
              type="button"
              className="rs-search-trigger"
              onClick={handleSearchClick}
              aria-label="Open command search"
            >
              <span className="rs-search-placeholder">Search repositories...</span>
              <kbd className="rs-kbd">Ctrl+K</kbd>
            </button>
          </div>

          <div className="rs-topbar-right">
            <Button
              size="sm"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            >
              {theme === "dark" ? "Light mode" : "Dark mode"}
            </Button>

            {user ? (
              <div className="rs-user-menu-wrap" ref={userMenuRef}>
                <button
                  type="button"
                  className="rs-btn rs-btn-sm rs-user-trigger"
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => setUserMenuOpen((open) => !open)}
                >
                  @{user.username} ▾
                </button>
                {userMenuOpen ? (
                  <div className="rs-user-dropdown" role="menu">
                    <Link
                      to={profilePath}
                      className="rs-dropdown-item"
                      role="menuitem"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      Profile
                    </Link>
                    <Link
                      to="/settings"
                      className="rs-dropdown-item"
                      role="menuitem"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      Settings
                    </Link>
                    <button
                      type="button"
                      className="rs-dropdown-item rs-dropdown-danger"
                      role="menuitem"
                      onClick={handleLogout}
                    >
                      Sign out
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <Link to="/login" className="rs-btn rs-btn-sm rs-btn-primary">
                Sign in
              </Link>
            )}
          </div>
        </header>

        {mobileOpen ? (
          <nav
            id="rs-mobile-sidebar"
            className="rs-mobile-drawer"
            aria-label="Mobile workspace navigation"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={linkClass}
                onClick={closeMobile}
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink to={profilePath} className={linkClass} onClick={closeMobile}>
              Profile
            </NavLink>
            {user ? (
              <Button onClick={handleLogout} style={{ marginTop: 8, width: "100%" }}>
                Sign out
              </Button>
            ) : null}
          </nav>
        ) : null}

        <div id="main-content" className="rs-shell-content">
          {children}
        </div>
      </div>
    </div>
  );
};
