import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { toApiClientError } from "../../lib/apiClient";
import { forgotPasswordWithApi } from "../../services/authApi";

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSentMessage(null);

    if (!email.trim()) {
      setErrorMessage("Please enter your email address.");
      return;
    }

    try {
      setSubmitting(true);
      const message = await forgotPasswordWithApi(email.trim().toLowerCase());
      setSentMessage(message);
    } catch (err) {
      setErrorMessage(toApiClientError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your account email and we will send a single-use reset link valid for 30 minutes."
      footer={
        <>
          Remembered your password? <Link to="/login">Sign in</Link>
        </>
      }
    >
      {errorMessage ? (
        <div className="rs-banner rs-banner-error" role="alert">
          {errorMessage}
        </div>
      ) : null}

      {sentMessage ? (
        <div className="rs-banner rs-banner-success" role="status">
          {sentMessage}
        </div>
      ) : null}

      <form className="rs-form" onSubmit={handleSubmit} noValidate>
        <div className="rs-field">
          <label className="rs-label" htmlFor="forgot-email">
            Email address
          </label>
          <input
            id="forgot-email"
            className="rs-input"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>

        <button type="submit" className="rs-btn-primary" disabled={submitting}>
          {submitting ? "Sending reset link..." : "Send password reset link"}
        </button>
      </form>
    </AuthLayout>
  );
};
