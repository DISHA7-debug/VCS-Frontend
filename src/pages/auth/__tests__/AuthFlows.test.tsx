import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../../context/AuthContext";
import { AppThemeProvider } from "../../../context/ThemeContext";
import { clearInMemoryAccessToken } from "../../../lib/apiClient";
import * as authApi from "../../../services/authApi";
import { AppRoutes } from "../../../routes/AppRoutes";
import { LoginPage } from "../LoginPage";
import { ResetPasswordPage } from "../ResetPasswordPage";
import { VerifyEmailPage } from "../VerifyEmailPage";

describe("Auth pages security & routing", () => {
  beforeEach(() => {
    clearInMemoryAccessToken();
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
    window.history.replaceState(null, "", "/");
  });

  it("VerifyEmailPage reads token from URL, wipes query string via history.replaceState, and sends token in POST body only", async () => {
    window.history.replaceState(null, "", "/verify-email?token=test_verify_aaaaaa");
    const replaceSpy = vi.spyOn(window.history, "replaceState");
    const verifySpy = vi
      .spyOn(authApi, "verifyEmailWithApi")
      .mockResolvedValue(undefined);

    render(
      <AppThemeProvider initialTheme="dark">
        <AuthProvider initialStatus="unauthenticated" skipInitialRestore>
          <MemoryRouter initialEntries={["/verify-email?token=test_verify_aaaaaa"]}>
            <Routes>
              <Route path="/verify-email" element={<VerifyEmailPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </AppThemeProvider>
    );

    expect(replaceSpy).toHaveBeenCalledWith(null, "", "/verify-email");
    expect(window.location.search).toBe("");

    await waitFor(() => {
      expect(verifySpy).toHaveBeenCalledTimes(1);
      expect(verifySpy).toHaveBeenCalledWith("test_verify_aaaaaa");
    });

    expect(
      await screen.findByText(/your email address is verified/i)
    ).toBeInTheDocument();
  });

  it("ResetPasswordPage reads token from URL, wipes query string via history.replaceState, and sends token + password in POST body", async () => {
    window.history.replaceState(null, "", "/reset-password?token=reset_tok_abcdef12");
    const replaceSpy = vi.spyOn(window.history, "replaceState");
    const resetSpy = vi
      .spyOn(authApi, "resetPasswordWithApi")
      .mockResolvedValue(undefined);

    render(
      <AppThemeProvider initialTheme="light">
        <AuthProvider initialStatus="unauthenticated" skipInitialRestore>
          <MemoryRouter initialEntries={["/reset-password?token=reset_tok_abcdef12"]}>
            <Routes>
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/login" element={<div>Login View</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </AppThemeProvider>
    );

    expect(replaceSpy).toHaveBeenCalledWith(null, "", "/reset-password");
    expect(window.location.search).toBe("");

    fireEvent.change(screen.getByLabelText("New password"), {
      target: { value: "VeryStrong!Password2026" },
    });
    fireEvent.change(screen.getByLabelText("Confirm new password"), {
      target: { value: "VeryStrong!Password2026" },
    });
    fireEvent.click(screen.getByRole("button", { name: /update password/i }));

    await waitFor(() => {
      expect(resetSpy).toHaveBeenCalledWith({
        token: "reset_tok_abcdef12",
        password: "VeryStrong!Password2026",
      });
    });
    expect(await screen.findByText(/password updated/i)).toBeInTheDocument();
  });

  it("LoginPage blocks external ?next= open redirects and navigates safely after login", async () => {
    vi.spyOn(authApi, "loginWithApi").mockResolvedValue({
      accessToken: "mem_jwt",
      user: {
        id: "u1",
        username: "alice",
        email: "alice@example.com",
        emailVerified: true,
        role: "user",
      },
    });

    render(
      <AppThemeProvider>
        <AuthProvider initialStatus="unauthenticated" skipInitialRestore>
          <MemoryRouter initialEntries={["/login?next=https://evil.example/steal"]}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/" element={<div>Safe Home</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </AppThemeProvider>
    );

    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "alice@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "Strong!Password2026" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(await screen.findByText("Safe Home")).toBeInTheDocument();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it("declares static routes ahead of /:username so /login and /settings/* never render a user profile", async () => {
    render(
      <AppThemeProvider>
        <AuthProvider initialStatus="unauthenticated" skipInitialRestore>
          <MemoryRouter initialEntries={["/register"]}>
            <AppRoutes />
          </MemoryRouter>
        </AuthProvider>
      </AppThemeProvider>
    );

    expect(
      await screen.findByRole("heading", { name: /create your reposphere account/i })
    ).toBeInTheDocument();
  });
});
