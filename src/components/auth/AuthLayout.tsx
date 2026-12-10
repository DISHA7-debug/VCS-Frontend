import React from "react";
import { Link } from "react-router-dom";
import { useAppTheme } from "../../hooks/useTheme";
import "../../styles/auth.css";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  title,
  subtitle,
  children,
  footer,
}) => {
  const { theme, toggleTheme } = useAppTheme();

  return (
    <div className="rs-auth-shell" data-testid="auth-layout">
      <header className="rs-auth-topbar">
        <Link to="/" className="rs-auth-brand-link" aria-label="RepoSphere home">
          <svg width="28" height="28" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <circle
              cx="32"
              cy="32"
              r="26"
              stroke="currentColor"
              strokeWidth="4"
              opacity="0.9"
            />
            <ellipse
              cx="32"
              cy="32"
              rx="26"
              ry="11"
              transform="rotate(-24 32 32)"
              stroke="#38BDF8"
              strokeWidth="3.5"
            />
            <circle cx="32" cy="32" r="6" fill="#6366F1" />
          </svg>
          <span>RepoSphere</span>
        </Link>

        <button
          type="button"
          className="rs-theme-toggle"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
        >
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
      </header>

      <main className="rs-auth-main">
        <section className="rs-auth-card" aria-labelledby="auth-heading">
          <h1 id="auth-heading" className="rs-auth-title">
            {title}
          </h1>
          <p className="rs-auth-subtitle">{subtitle}</p>
          {children}
        </section>

        {footer ? <div className="rs-auth-footer">{footer}</div> : null}
      </main>
    </div>
  );
};
