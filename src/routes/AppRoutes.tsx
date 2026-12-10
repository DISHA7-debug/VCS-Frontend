import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Dashboard from "../components/dashboard/Dashboard";
import Issue from "../components/issue/Issue";
import Navbar from "../components/Navbar";
import CreateRepo from "../components/repo/CreateRepo";
import RepoDetails from "../components/repo/RepoDetails";
import Profile from "../components/user/Profile";
import { ProtectedRoute } from "../components/auth/ProtectedRoute";
import { ForgotPasswordPage } from "../pages/auth/ForgotPasswordPage";
import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";
import { ResetPasswordPage } from "../pages/auth/ResetPasswordPage";
import { VerifyEmailPage } from "../pages/auth/VerifyEmailPage";

const ComingSoonPage: React.FC<{ title: string; subtitle: string }> = ({
  title,
  subtitle,
}) => (
  <>
    <Navbar />
    <main style={{ maxWidth: 720, margin: "48px auto", padding: "0 16px" }}>
      <h1>{title}</h1>
      <p style={{ color: "#94a3b8" }}>{subtitle}</p>
    </main>
  </>
);

/**
 * Static routes are declared BEFORE dynamic `/:username` and `/:owner/:name`
 * routes so system/auth paths never collide with user or repository handles.
 */
export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public static auth routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/auth" element={<Navigate to="/login" replace />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/signup" element={<Navigate to="/register" replace />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Protected static application routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/new" element={<CreateRepo />} />
        <Route path="/create" element={<Navigate to="/new" replace />} />
        <Route
          path="/explore"
          element={
            <ComingSoonPage
              title="Explore"
              subtitle="Public repository directory will arrive in the upcoming frontend PRs."
            />
          }
        />
        <Route
          path="/settings/*"
          element={
            <ComingSoonPage
              title="Settings"
              subtitle="Profile, active sessions, and personal access token controls are scheduled for PR 3."
            />
          }
        />
        <Route path="/issues" element={<Issue />} />
        <Route path="/repo/:id" element={<RepoDetails />} />
        <Route path="/profile" element={<Profile />} />

        {/* Dynamic user and repository routes (declared after static routes) */}
        <Route path="/:owner/:name" element={<RepoDetails />} />
        <Route path="/:username" element={<Profile />} />
      </Route>
    </Routes>
  );
};
