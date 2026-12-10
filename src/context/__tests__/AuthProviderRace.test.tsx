import React from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../context/AuthContext";
import { useAuth } from "../../hooks/useAuth";
import { clearInMemoryAccessToken, setInMemoryAccessToken } from "../../lib/apiClient";
import * as authApi from "../../services/authApi";

const StatusProbe: React.FC = () => {
  const { status, user } = useAuth();
  return (
    <div>
      <span data-testid="auth-status">{status}</span>
      <span data-testid="auth-user">{user?.username ?? "none"}</span>
    </div>
  );
};

describe("AuthProvider StrictMode dedup & cross-tab BroadcastChannel logout", () => {
  beforeEach(() => {
    clearInMemoryAccessToken();
    localStorage.clear();
    sessionStorage.clear();
    document.cookie = "rs_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  });

  afterEach(() => {
    document.cookie = "rs_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    vi.restoreAllMocks();
  });

  it("skips startup refresh when rs_session hint cookie is absent (no failing /refresh request)", async () => {
    const restoreSpy = vi.spyOn(authApi, "restoreAuthSession");

    render(
      <React.StrictMode>
        <AuthProvider>
          <StatusProbe />
        </AuthProvider>
      </React.StrictMode>
    );

    expect(screen.getByTestId("auth-status")).toHaveTextContent("unauthenticated");
    expect(screen.getByTestId("auth-user")).toHaveTextContent("none");
    expect(restoreSpy).not.toHaveBeenCalled();
  });

  it("issues exactly ONE restore refresh request even when mounted inside React.StrictMode when rs_session=1 is present", async () => {
    document.cookie = "rs_session=1; path=/";
    const restoreSpy = vi.spyOn(authApi, "restoreAuthSession").mockResolvedValue({
      id: "user-1",
      username: "alice",
      email: "alice@example.com",
      emailVerified: true,
      role: "user",
    });

    render(
      <React.StrictMode>
        <AuthProvider>
          <StatusProbe />
        </AuthProvider>
      </React.StrictMode>
    );

    await waitFor(() => {
      expect(screen.getByTestId("auth-status")).toHaveTextContent("authenticated");
    });

    expect(screen.getByTestId("auth-user")).toHaveTextContent("alice");
    expect(restoreSpy).toHaveBeenCalledTimes(1);
  });

  it("propagates logout across tabs via BroadcastChannel without using localStorage or sessionStorage", async () => {
    const listeners = new Set<(ev: MessageEvent) => void>();

    class FakeBroadcastChannel {
      constructor(public name: string) {}
      addEventListener(_type: string, fn: (ev: MessageEvent) => void) {
        listeners.add(fn);
      }
      removeEventListener(_type: string, fn: (ev: MessageEvent) => void) {
        listeners.delete(fn);
      }
      postMessage(data: unknown) {
        const event = { data } as MessageEvent;
        for (const fn of listeners) {
          fn(event);
        }
      }
      close() {}
    }

    vi.stubGlobal("BroadcastChannel", FakeBroadcastChannel);
    setInMemoryAccessToken("fake-session-jwt");

    render(
      <AuthProvider
        initialUser={{
          id: "user-1",
          username: "alice",
          email: "alice@example.com",
          emailVerified: true,
          role: "user",
        }}
        skipInitialRestore
      >
        <StatusProbe />
      </AuthProvider>
    );

    expect(screen.getByTestId("auth-status")).toHaveTextContent("authenticated");

    // Simulate Tab B logging out via BroadcastChannel
    await act(async () => {
      const otherTab = new BroadcastChannel("reposphere-auth");
      otherTab.postMessage({ type: "LOGOUT" });
      otherTab.close();
    });

    expect(screen.getByTestId("auth-status")).toHaveTextContent("unauthenticated");
    expect(screen.getByTestId("auth-user")).toHaveTextContent("none");
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });
});
