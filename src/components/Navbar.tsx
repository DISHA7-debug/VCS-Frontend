import React, { useEffect, useRef, useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import brandLogo from "../assets/brand-logo.svg";
import { useAuth } from "../hooks/useAuth";
import { useAppTheme } from "../hooks/useTheme";
import { Button } from "./ui/Primitives";
import "./navbar.css";

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useAppTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);
  const mobileDrawerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (mobileOpen) {
      const firstFocusable =
        mobileDrawerRef.current?.querySelector<HTMLElement>("a, button");
      firstFocusable?.focus();
    }
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMobileOpen(false);
        toggleBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const closeMobile = () => setMobileOpen(false);

  const handleLogout = async () => {
    closeMobile();
    await logout();
    navigate("/login");
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? "rs-nav-link rs-nav-link-active" : "rs-nav-link";

  const profilePath = user?.username ? `/${user.username}` : "/profile";

  const renderLinks = () =>
    user ? (
      <>
        <NavLink to="/" end className={navLinkClass} onClick={closeMobile}>
          Dashboard
        </NavLink>
        <NavLink to="/new" className={navLinkClass} onClick={closeMobile}>
          New Repo
        </NavLink>
        <NavLink to="/issues" className={navLinkClass} onClick={closeMobile}>
          Issues
        </NavLink>
        <NavLink to="/explore" className={navLinkClass} onClick={closeMobile}>
          Explore
        </NavLink>
        <NavLink to={profilePath} className={navLinkClass} onClick={closeMobile}>
          Profile
        </NavLink>
        <NavLink to="/settings" className={navLinkClass} onClick={closeMobile}>
          Settings
        </NavLink>
      </>
    ) : (
      <>
        <NavLink to="/explore" className={navLinkClass} onClick={closeMobile}>
          Explore
        </NavLink>
      </>
    );

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="nav-left" onClick={closeMobile}>
          <img src={brandLogo} alt="RepoSphere" className="logo" />
          <span className="brand">RepoSphere</span>
        </Link>

        <nav className="nav-desktop" aria-label="Main navigation">
          {renderLinks()}
          <Button
            size="sm"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </Button>
          {user ? (
            <Button size="sm" onClick={handleLogout}>
              Sign out
            </Button>
          ) : (
            <>
              <Link to="/login" className="rs-btn rs-btn-sm">
                Sign in
              </Link>
              <Link to="/register" className="rs-btn rs-btn-sm rs-btn-primary">
                Get started
              </Link>
            </>
          )}
        </nav>

        <div className="nav-mobile-controls">
          <Button
            size="sm"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            {theme === "dark" ? "Light" : "Dark"}
          </Button>
          <button
            ref={toggleBtnRef}
            type="button"
            className="rs-icon-btn nav-hamburger"
            aria-expanded={mobileOpen}
            aria-controls="rs-mobile-nav"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setMobileOpen((open) => !open)}
          >
            <span aria-hidden="true">{mobileOpen ? "✕" : "☰"}</span>
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <nav
          ref={mobileDrawerRef}
          id="rs-mobile-nav"
          className="nav-mobile-drawer"
          aria-label="Mobile navigation"
        >
          <div className="nav-mobile-links">{renderLinks()}</div>
          <div className="nav-mobile-actions">
            {user ? (
              <Button onClick={handleLogout} style={{ width: "100%" }}>
                Sign out
              </Button>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rs-btn"
                  style={{ width: "100%", textAlign: "center" }}
                  onClick={closeMobile}
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rs-btn rs-btn-primary"
                  style={{ width: "100%", textAlign: "center" }}
                  onClick={closeMobile}
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </nav>
      ) : null}
    </header>
  );
};

export default Navbar;
