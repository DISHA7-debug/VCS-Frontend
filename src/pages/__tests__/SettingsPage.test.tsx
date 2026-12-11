import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../../context/AuthContext";
import { AppThemeProvider } from "../../context/ThemeContext";
import { ToastProvider } from "../../context/ToastContext";
import * as authApi from "../../services/authApi";
import * as userApi from "../../services/userApi";
import { SettingsPage } from "../SettingsPage";

const FAKE_USER: authApi.AuthUser = {
  id: "u-settings-1",
  username: "settings-dev",
  email: "settings-dev@example.com",
  emailVerified: true,
  role: "user",
  bio: "Initial bio",
  avatarUrl: "",
  createdAt: "2026-01-01T00:00:00.000Z",
};

function renderSettings(initialRoute = "/settings/profile") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <AppThemeProvider>
        <ToastProvider>
          <AuthProvider
            initialUser={FAKE_USER}
            initialStatus="authenticated"
            skipInitialRestore
          >
            <MemoryRouter initialEntries={[initialRoute]}>
              <Routes>
                <Route path="/settings/:section" element={<SettingsPage />} />
                <Route path="/login" element={<div>Login page</div>} />
              </Routes>
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </AppThemeProvider>
    </QueryClientProvider>
  );
}

describe("SettingsPage (PR 3C)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    document.cookie = "rs_theme=; Max-Age=0; path=/";
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads profile, shows sticky unsaved bar on edit, cancels cleanly, and saves updates via PATCH /api/v1/me", async () => {
    vi.spyOn(userApi, "getMeProfile").mockResolvedValue(FAKE_USER);
    vi.spyOn(authApi, "fetchCurrentUser").mockResolvedValue({
      ...FAKE_USER,
      bio: "Updated bio text",
    });
    const updateSpy = vi.spyOn(userApi, "updateMeProfile").mockResolvedValue({
      ...FAKE_USER,
      bio: "Updated bio text",
    });

    renderSettings("/settings/profile");

    const bioInput = await screen.findByLabelText("Bio");
    expect(screen.queryByRole("region", { name: "Unsaved profile changes" })).toBeNull();

    fireEvent.change(bioInput, { target: { value: "Draft edit" } });
    expect(screen.getByRole("region", { name: "Unsaved profile changes" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect((bioInput as HTMLTextAreaElement).value).toBe("Initial bio");
    expect(screen.queryByRole("region", { name: "Unsaved profile changes" })).toBeNull();

    fireEvent.change(bioInput, { target: { value: "Updated bio text" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith({ bio: "Updated bio text" });
    });
  });

  it("lists active sessions, revokes one session, and signs out everywhere", async () => {
    vi.spyOn(userApi, "listSessions").mockResolvedValue([
      {
        familyId: "fam-alpha-1111",
        ip: "203.0.113.10",
        userAgent: "Mozilla/5.0 TestBrowser",
        createdAt: "2026-12-10T10:00:00.000Z",
        expiresAt: "2027-01-10T10:00:00.000Z",
      },
    ]);
    const revokeSpy = vi.spyOn(userApi, "revokeSession").mockResolvedValue(undefined);
    const logoutAllSpy = vi
      .spyOn(authApi, "logoutAllFromApi")
      .mockResolvedValue(undefined);

    renderSettings("/settings/security");

    expect(await screen.findByText(/203\.0\.113\.10/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Revoke" }));

    await waitFor(() => {
      expect(revokeSpy).toHaveBeenCalledWith("fam-alpha-1111");
    });

    fireEvent.click(screen.getByRole("button", { name: "Sign out everywhere" }));
    await waitFor(() => {
      expect(logoutAllSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByText("Login page")).toBeTruthy();
    });
  });

  it("shows a newly created PAT once with copy + warning and clears it on close or route change", async () => {
    const fakeCreatedRaw = "rsp_00000000_00000000000000000000000000000000";
    vi.spyOn(userApi, "listPersonalAccessTokens").mockResolvedValue([
      {
        id: "pat-existing-1",
        name: "Old CLI Token",
        prefix: "11111111",
        scopes: ["repo:read"],
        expiresAt: null,
        lastUsedAt: null,
        revokedAt: null,
        createdAt: "2026-12-01T00:00:00.000Z",
      },
    ]);
    vi.spyOn(userApi, "createPersonalAccessToken").mockResolvedValue({
      token: fakeCreatedRaw,
      personalAccessToken: {
        id: "pat-new-2",
        name: "Laptop CLI",
        prefix: "00000000",
        scopes: ["repo:read", "repo:write"],
        expiresAt: "2027-03-11T00:00:00.000Z",
        lastUsedAt: null,
        revokedAt: null,
        createdAt: "2026-12-11T00:00:00.000Z",
      },
    });
    const revokeTokenSpy = vi
      .spyOn(userApi, "revokePersonalAccessToken")
      .mockResolvedValue(undefined);

    renderSettings("/settings/tokens");

    expect((await screen.findAllByText("Old CLI Token")).length).toBeGreaterThan(0);
    expect(screen.getByTestId("pat-management-notice").textContent).toMatch(
      /cannot create, view, or revoke other personal access tokens/i
    );
    expect(screen.getByTestId("pat-write-warning")).toBeTruthy();

    const writeCheckbox = screen.getByRole("checkbox", { name: /repo:write/i });
    fireEvent.click(writeCheckbox);
    expect(screen.queryByTestId("pat-write-warning")).toBeNull();
    expect(screen.getByTestId("pat-management-notice")).toBeTruthy();
    fireEvent.click(writeCheckbox);
    expect(screen.getByTestId("pat-write-warning")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Token note"), {
      target: { value: "Laptop CLI" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Generate token" }));

    const reveal = await screen.findByTestId("pat-reveal-value");
    expect(reveal.textContent).toContain(fakeCreatedRaw);
    expect(screen.getByText(/will not be shown again/i)).toBeTruthy();

    // Closing the dialog clears the token from DOM & component state
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByTestId("pat-reveal-value")).toBeNull();
    expect(screen.queryByText(fakeCreatedRaw)).toBeNull();

    // Create a second time and verify navigating to another settings route also clears it
    fireEvent.change(screen.getByLabelText("Token note"), {
      target: { value: "Second CLI" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Generate token" }));
    expect(await screen.findByTestId("pat-reveal-value")).toBeTruthy();

    fireEvent.click(screen.getByRole("link", { name: "Appearance" }));
    expect(screen.queryByTestId("pat-reveal-value")).toBeNull();
    expect(screen.queryByText(fakeCreatedRaw)).toBeNull();

    // Navigate back to tokens — raw token does not reappear and revoke works
    fireEvent.click(screen.getByRole("link", { name: "Access tokens" }));
    expect((await screen.findAllByText("Old CLI Token")).length).toBeGreaterThan(0);
    expect(screen.queryByText(fakeCreatedRaw)).toBeNull();

    const revokeButtons = screen.getAllByRole("button", { name: "Revoke" });
    expect(revokeButtons[0]).toBeTruthy();
    fireEvent.click(revokeButtons[0]!);
    await waitFor(() => {
      expect(revokeTokenSpy).toHaveBeenCalledWith("pat-existing-1");
    });
  });

  it("switches themes in Appearance without using localStorage", () => {
    renderSettings("/settings/appearance");
    fireEvent.click(screen.getByRole("button", { name: /Warm Stone Light/i }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(window.localStorage.length).toBe(0);
  });

  it("rejects non-HTTPS avatar URLs in Profile settings and falls back to initials when an image fails to load", async () => {
    vi.spyOn(userApi, "getMeProfile").mockResolvedValue(FAKE_USER);
    const updateSpy = vi.spyOn(userApi, "updateMeProfile");

    renderSettings("/settings/profile");
    const avatarInput = await screen.findByLabelText("Avatar URL");

    // Empty avatar displays initials placeholder
    expect(screen.getByLabelText("settings-dev avatar placeholder")).toBeTruthy();

    // Non-HTTPS URL (http://) is rejected before API call
    fireEvent.change(avatarInput, { target: { value: "http://insecure.example/a.png" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(
      await screen.findByText(/Avatar URL must start with https:\/\//i)
    ).toBeTruthy();
    expect(updateSpy).not.toHaveBeenCalled();

    // Valid HTTPS URL renders <img> with no-referrer, and falls back cleanly on onError
    fireEvent.change(avatarInput, {
      target: { value: "https://avatars.example.com/u/1.png" },
    });
    const img = screen.getByAltText("settings-dev avatar") as HTMLImageElement;
    expect(img.getAttribute("referrerpolicy")).toBe("no-referrer");
    fireEvent.error(img);
    expect(screen.getByLabelText("settings-dev avatar placeholder")).toBeTruthy();
  });
});
