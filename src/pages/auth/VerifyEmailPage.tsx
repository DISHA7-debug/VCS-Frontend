import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { useAuth } from "../../hooks/useAuth";
import { toApiClientError } from "../../lib/apiClient";
import { resendVerificationWithApi, verifyEmailWithApi } from "../../services/authApi";

function extractTokenFromLocation(): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("token")?.trim() ?? "";
}

export const VerifyEmailPage: React.FC = () => {
  const { status: authStatus, refreshUser, user } = useAuth();
  const [token] = useState<string>(() => extractTokenFromLocation());
  const submittedRef = useRef(false);

  const [verifyState, setVerifyState] = useState<
    "idle" | "verifying" | "verified" | "error"
  >(() => (token ? "verifying" : "idle"));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [resendEmail, setResendEmail] = useState("");
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  // Immediately strip sensitive token from the browser URL bar before async requests.
  useLayoutEffect(() => {
    if (typeof window !== "undefined" && window.location.search) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (!token || submittedRef.current) {
      return;
    }
    submittedRef.current = true;

    void verifyEmailWithApi(token)
      .then(async () => {
        setVerifyState("verified");
        if (authStatus === "authenticated") {
          await refreshUser();
        }
      })
      .catch((err) => {
        setVerifyState("error");
        setErrorMessage(toApiClientError(err).message);
      });
  }, [authStatus, refreshUser, token]);

  const handleResend = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setResendStatus(null);
    try {
      setResending(true);
      const message = await resendVerificationWithApi(resendEmail.trim() || user?.email);
      setResendStatus(message);
    } catch (err) {
      setErrorMessage(toApiClientError(err).message);
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      title="Verify your email"
      subtitle="Confirm your email address to unlock public repository creation and pushes."
      footer={
        <>
          <Link to={authStatus === "authenticated" ? "/" : "/login"}>
            {authStatus === "authenticated" ? "Return to dashboard" : "Back to sign in"}
          </Link>
        </>
      }
    >
      {verifyState === "verifying" ? (
        <div className="rs-banner rs-banner-success" role="status">
          Verifying your email token...
        </div>
      ) : null}

      {verifyState === "verified" ? (
        <div className="rs-banner rs-banner-success" role="status">
          Your email address is verified. You now have full repository access.
        </div>
      ) : null}

      {errorMessage ? (
        <div className="rs-banner rs-banner-error" role="alert">
          {errorMessage}
        </div>
      ) : null}

      {resendStatus ? (
        <div className="rs-banner rs-banner-success" role="status">
          {resendStatus}
        </div>
      ) : null}

      {verifyState === "idle" ? (
        <p className="rs-auth-subtitle">
          Open the verification link from your inbox, or request a new link below.
        </p>
      ) : null}

      {verifyState !== "verified" ? (
        <form className="rs-form" onSubmit={handleResend} noValidate>
          <div className="rs-field">
            <label className="rs-label" htmlFor="resend-email">
              Email address
            </label>
            <input
              id="resend-email"
              className="rs-input"
              type="email"
              autoComplete="email"
              value={resendEmail}
              onChange={(e) => setResendEmail(e.target.value)}
              placeholder={user?.email || "you@example.com"}
            />
          </div>
          <button type="submit" className="rs-btn-secondary" disabled={resending}>
            {resending ? "Sending link..." : "Resend verification email"}
          </button>
        </form>
      ) : null}
    </AuthLayout>
  );
};
