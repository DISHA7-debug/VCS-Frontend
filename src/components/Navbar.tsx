import React from "react";
import { Link, useNavigate } from "react-router-dom";
import brandLogo from "../assets/brand-logo.svg";
import { useAuth } from "../hooks/useAuth";
import { useAppTheme } from "../hooks/useTheme";
import "./navbar.css";

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useAppTheme();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <header className="navbar">
      <Link to="/" className="nav-left">
        <img src={brandLogo} alt="RepoSphere" className="logo" />
        <span className="brand">RepoSphere</span>
      </Link>

      <nav className="nav-right" aria-label="Main navigation">
        <Link to="/new">New Repo</Link>
        <Link to="/issues">Issues</Link>
        <Link to={user?.username ? `/${user.username}` : "/profile"}>Profile</Link>
        <button
          type="button"
          className="nav-action-btn"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
        >
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
        {user ? (
          <button type="button" className="nav-action-btn" onClick={handleLogout}>
            Sign out
          </button>
        ) : null}
      </nav>
    </header>
  );
};

export default Navbar;
