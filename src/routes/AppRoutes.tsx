import React, { Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "../components/AppShell";
import { ProtectedRoute } from "../components/auth/ProtectedRoute";
import { useAuth } from "../hooks/useAuth";
import CreateRepoPage from "../pages/CreateRepoPage";
import DashboardPage from "../pages/DashboardPage";
import { ExplorePage } from "../pages/ExplorePage";
import IssuesPage from "../pages/IssuesPage";
import { LandingPage } from "../pages/LandingPage";
import ProfilePage from "../pages/ProfilePage";
import RepoDetailsPage from "../pages/RepoDetailsPage";
import { ForgotPasswordPage } from "../pages/auth/ForgotPasswordPage";
import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";
import { ResetPasswordPage } from "../pages/auth/ResetPasswordPage";
import { VerifyEmailPage } from "../pages/auth/VerifyEmailPage";

const DevStyleguidePage = import.meta.env.DEV
  ? React.lazy(() =>
      import("../pages/StyleguidePage").then((m) => ({ default: m.StyleguidePage }))
    )
  : null;

const ComingSoonPage: React.FC<{ title: string; subtitle: string }> = ({
  title,
  subtitle,
}) => (
  <AppShell>
    <main className="rs-page" style={{ maxWidth: 720 }}>
      <h1>{title}</h1>
      <p style={{ color: "var(--rs-text-muted)" }}>{subtitle}</p>
    </main>
  </AppShell>
);

const HomeRoute: React.FC = () => {
  const { status } = useAuth();
  if (status === "loading") {
    return (
      <div
        className="rs-loading-screen"
        role="status"
        aria-live="polite"
        aria-label="Restoring session"
      >
        Restoring session...
      </div>
    );
  }
  return status === "authenticated" ? <DashboardPage /> : <LandingPage />;
};

/**
 * Static routes are declared BEFORE dynamic `/:username` and `/:owner/:name`
 * routes so system/auth paths never collide with user or repository handles.
 */
export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Dev-only design system showcase (excluded from production navigation and build output) */}
      {DevStyleguidePage ? (
        <Route
          path="/styleguide"
          element={
            <Suspense fallback={null}>
              <DevStyleguidePage />
            </Suspense>
          }
        />
      ) : null}

      {/* Public root & static auth/discovery routes */}
      <Route path="/" element={<HomeRoute />} />
      <Route path="/explore" element={<ExplorePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/auth" element={<Navigate to="/login" replace />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/signup" element={<Navigate to="/register" replace />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Protected static application routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/new" element={<CreateRepoPage />} />
        <Route path="/create" element={<Navigate to="/new" replace />} />
        <Route
          path="/settings/*"
          element={
            <ComingSoonPage
              title="Settings"
              subtitle="Profile, active sessions, and personal access token controls ship in PR 3C."
            />
          }
        />
        <Route path="/issues" element={<IssuesPage />} />
        <Route path="/repo/:id" element={<Navigate to="/" replace />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/:owner/:name/issues" element={<IssuesPage />} />
      </Route>

      {/* Publicly viewable repository & profile routes (private repos 404 via API) */}
      <Route path="/:owner/:name" element={<RepoDetailsPage />} />
      <Route path="/:username" element={<ProfilePage />} />
    </Routes>
  );
};
