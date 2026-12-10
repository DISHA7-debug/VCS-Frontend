import React, { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { useAuth } from "../../hooks/useAuth";
import { toApiClientError } from "../../lib/apiClient";
import { sanitizeNextPath } from "../../lib/navigation";

const USERNAME_PATTERN = /^[a-z0-9-]{3,39}$/;

export const RegisterPage: React.FC = () => {
  const { status, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextTarget = sanitizeNextPath(searchParams.get("next"));

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [neutralNotice, setNeutralNotice] = useState<string | null>(null);

  if (status === "authenticated") {
    return <Navigate to={nextTarget} replace />;
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setNeutralNotice(null);

    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();

    if (!USERNAME_PATTERN.test(normalizedUsername)) {
      setErrorMessage("Username must be 3-39 lowercase letters, numbers, or hyphens.");
      return;
    }
    if (!normalizedEmail) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (password.length < 10) {
      setErrorMessage("Password must be at least 10 characters.");
      return;
    }

    try {
      setSubmitting(true);
      const outcome = await register({
        username: normalizedUsername,
        email: normalizedEmail,
        password,
      });
      if (outcome.neutral) {
        setNeutralNotice(outcome.message);
        return;
      }
      navigate(nextTarget, { replace: true });
    } catch (err) {
      setErrorMessage(toApiClientError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const loginLink =
    nextTarget !== "/" ? `/login?next=${encodeURIComponent(nextTarget)}` : "/login";

  return (
    <AuthLayout
      title="Create your RepoSphere account"
      subtitle="Claim your username and start pushing repositories via CLI or web."
      footer={
        <>
          Already have an account? <Link to={loginLink}>Sign in</Link>
        </>
      }
    >
      {errorMessage ? (
        <div className="rs-banner rs-banner-error" role="alert">
          {errorMessage}
        </div>
      ) : null}

      {neutralNotice ? (
        <div className="rs-banner rs-banner-success" role="status">
          {neutralNotice}
        </div>
      ) : null}

      <form className="rs-form" onSubmit={handleSubmit} noValidate>
        <div className="rs-field">
          <label className="rs-label" htmlFor="register-username">
            Username
          </label>
          <input
            id="register-username"
            className="rs-input"
            type="text"
            autoComplete="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="alice-dev"
          />
          <p className="rs-hint">3–39 characters: lowercase letters, numbers, or `-`.</p>
        </div>

        <div className="rs-field">
          <label className="rs-label" htmlFor="register-email">
            Email address
          </label>
          <input
            id="register-email"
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
          <label className="rs-label" htmlFor="register-password">
            Password
          </label>
          <input
            id="register-password"
            className="rs-input"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <p className="rs-hint">Minimum 10 characters.</p>
        </div>

        <button type="submit" className="rs-btn-primary" disabled={submitting}>
          {submitting ? "Creating account..." : "Create account"}
        </button>
      </form>
    </AuthLayout>
  );
};
