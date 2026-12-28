import React, { Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "../components/auth/ProtectedRoute";
import { useAuth } from "../hooks/useAuth";

const CreateRepoPage = React.lazy(() => import("../pages/CreateRepoPage"));
const DashboardPage = React.lazy(() => import("../pages/DashboardPage"));
const ExplorePage = React.lazy(() =>
  import("../pages/ExplorePage").then((m) => ({ default: m.ExplorePage }))
);
const IssuesPage = React.lazy(() => import("../pages/IssuesPage"));
const LandingPage = React.lazy(() =>
  import("../pages/LandingPage").then((m) => ({ default: m.LandingPage }))
);
const NotFoundPage = React.lazy(() =>
  import("../pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage }))
);
const ProfilePage = React.lazy(() => import("../pages/ProfilePage"));
const RepoDetailsPage = React.lazy(() => import("../pages/RepoDetailsPage"));
const SettingsPage = React.lazy(() =>
  import("../pages/SettingsPage").then((m) => ({ default: m.SettingsPage }))
);
const ForgotPasswordPage = React.lazy(() =>
  import("../pages/auth/ForgotPasswordPage").then((m) => ({
    default: m.ForgotPasswordPage,
  }))
);
const LoginPage = React.lazy(() =>
  import("../pages/auth/LoginPage").then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = React.lazy(() =>
  import("../pages/auth/RegisterPage").then((m) => ({ default: m.RegisterPage }))
);
const ResetPasswordPage = React.lazy(() =>
  import("../pages/auth/ResetPasswordPage").then((m) => ({
    default: m.ResetPasswordPage,
  }))
);
const VerifyEmailPage = React.lazy(() =>
  import("../pages/auth/VerifyEmailPage").then((m) => ({ default: m.VerifyEmailPage }))
);

const DevStyleguidePage = import.meta.env.DEV
  ? React.lazy(() =>
      import("../pages/StyleguidePage").then((m) => ({ default: m.StyleguidePage }))
    )
  : null;

const RouteLoadingFallback: React.FC = () => (
  <div
    className="rs-loading-screen"
    role="status"
    aria-live="polite"
    aria-label="Loading view"
  >
    Loading...
  </div>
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
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        {/* Dev-only design system showcase (excluded from production navigation and build output) */}
        {DevStyleguidePage ? (
          <Route path="/styleguide" element={<DevStyleguidePage />} />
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
          <Route path="/settings" element={<Navigate to="/settings/profile" replace />} />
          <Route path="/settings/:section" element={<SettingsPage />} />
          <Route path="/issues" element={<IssuesPage />} />
          <Route path="/repo/:id" element={<Navigate to="/" replace />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/:owner/:name/issues" element={<IssuesPage />} />
        </Route>

        {/* Publicly viewable repository & profile routes (private repos 404 via API) */}
        <Route
          path="/:owner/:name/commits"
          element={<RepoDetailsPage initialTab="commits" />}
        />
        <Route
          path="/:owner/:name/commits/:hash"
          element={<RepoDetailsPage initialTab="commits" />}
        />
        <Route
          path="/:owner/:name/compare/:range"
          element={<RepoDetailsPage initialTab="compare" />}
        />
        <Route path="/:owner/:name" element={<RepoDetailsPage />} />
        <Route path="/:username" element={<ProfilePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
};
