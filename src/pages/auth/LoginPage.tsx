import React, { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { useAuth } from "../../hooks/useAuth";
import { toApiClientError } from "../../lib/apiClient";
import { sanitizeNextPath } from "../../lib/navigation";

export const LoginPage: React.FC = () => {
  const { status, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextTarget = sanitizeNextPath(searchParams.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (status === "authenticated") {
    return <Navigate to={nextTarget} replace />;
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage("Please enter both your email address and password.");
      return;
    }

    try {
      setSubmitting(true);
      await login({ email: email.trim().toLowerCase(), password });
      navigate(nextTarget, { replace: true });
    } catch (err) {
      setErrorMessage(toApiClientError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const registerLink =
    nextTarget !== "/" ? `/register?next=${encodeURIComponent(nextTarget)}` : "/register";

  return (
    <AuthLayout
      title="Sign in to RepoSphere"
      subtitle="Access your repositories, commits, and issues securely."
      footer={
        <>
          New to RepoSphere? <Link to={registerLink}>Create an account</Link>
        </>
      }
    >
      {errorMessage ? (
        <div className="rs-banner rs-banner-error" role="alert">
          {errorMessage}
        </div>
      ) : null}

      <form className="rs-form" onSubmit={handleSubmit} noValidate>
        <div className="rs-field">
          <label className="rs-label" htmlFor="login-email">
            Email address
          </label>
          <input
            id="login-email"
            className="rs-input"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>

        <div className="rs-field">
          <div className="rs-field-header">
            <label className="rs-label" htmlFor="login-password">
              Password
            </label>
            <Link to="/forgot-password" className="rs-inline-link">
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            className="rs-input"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button type="submit" className="rs-btn-primary" disabled={submitting}>
          {submitting ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </AuthLayout>
  );
};
