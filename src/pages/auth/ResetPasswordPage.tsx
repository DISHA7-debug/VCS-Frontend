import React, { useLayoutEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { toApiClientError } from "../../lib/apiClient";
import { resetPasswordWithApi } from "../../services/authApi";

function extractTokenFromLocation(): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("token")?.trim() ?? "";
}

export const ResetPasswordPage: React.FC = () => {
  const [token] = useState<string>(() => extractTokenFromLocation());
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  // Immediately strip the reset token from the browser URL bar.
  useLayoutEffect(() => {
    if (typeof window !== "undefined" && window.location.search) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!token) {
      setErrorMessage("Missing reset token. Please request a new password reset email.");
      return;
    }
    if (newPassword.length < 10) {
      setErrorMessage("New password must be at least 10 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    try {
      setSubmitting(true);
      await resetPasswordWithApi({ token, password: newPassword });
      setCompleted(true);
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setErrorMessage(toApiClientError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Setting a new password will sign out all active sessions for security."
      footer={
        <>
          <Link to="/login">Return to sign in</Link>
        </>
      }
    >
      {errorMessage ? (
        <div className="rs-banner rs-banner-error" role="alert">
          {errorMessage}
        </div>
      ) : null}

      {completed ? (
        <div className="rs-banner rs-banner-success" role="status">
          Password updated. All previous sessions have been revoked — please{" "}
          <Link to="/login" className="rs-inline-link">
            sign in
          </Link>{" "}
          with your new password.
        </div>
      ) : !token ? (
        <div className="rs-banner rs-banner-error" role="alert">
          Missing or invalid reset link.{" "}
          <Link to="/forgot-password" className="rs-inline-link">
            Request a new reset email
          </Link>
          .
        </div>
      ) : (
        <form className="rs-form" onSubmit={handleSubmit} noValidate>
          <div className="rs-field">
            <label className="rs-label" htmlFor="reset-password">
              New password
            </label>
            <input
              id="reset-password"
              className="rs-input"
              type="password"
              autoComplete="new-password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <p className="rs-hint">Minimum 10 characters.</p>
          </div>

          <div className="rs-field">
            <label className="rs-label" htmlFor="reset-confirm">
              Confirm new password
            </label>
            <input
              id="reset-confirm"
              className="rs-input"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="rs-btn-primary" disabled={submitting}>
            {submitting ? "Updating password..." : "Update password"}
          </button>
        </form>
      )}
    </AuthLayout>
  );
};
