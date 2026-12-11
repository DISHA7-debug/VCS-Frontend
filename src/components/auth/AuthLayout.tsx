import React from "react";
import { Link } from "react-router-dom";
import { useAppTheme } from "../../hooks/useTheme";
import { BrandLockup } from "../ui/BrandLockup";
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
          <BrandLockup size="sm" />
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
