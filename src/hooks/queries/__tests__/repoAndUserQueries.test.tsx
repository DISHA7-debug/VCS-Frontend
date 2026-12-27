import React from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthContext, type AuthContextValue } from "../../../context/authContextValue";
import { createQueryClient } from "../../../lib/queryClient";
import { queryKeys } from "../../../lib/queryKeys";
import * as repoApi from "../../../services/repoApi";
import * as userApi from "../../../services/userApi";
import { useCreateRepoMutation, useRepoDetailQuery } from "../useRepoQueries";
import { useUserReposQuery } from "../useUserQueries";

function makeAuthValue(
  status: AuthContextValue["status"],
  userId?: string
): AuthContextValue {
  return {
    status,
    user: userId
      ? {
          id: userId,
          username: "disha",
          email: "disha@example.com",
          emailVerified: true,
          role: "user",
        }
      : null,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    logoutAll: vi.fn(),
    refreshUser: vi.fn(),
  };
}

describe("TanStack Query hooks (1b-i)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads user repositories via useUserReposQuery", async () => {
    const queryClient = createQueryClient();
    vi.spyOn(userApi, "listUserRepos").mockResolvedValue({
      items: [
        {
          id: "r1",
          name: "alpha",
          description: "Alpha repo",
          visibility: "public",
          defaultBranch: "main",
          topics: [],
          starCount: 0,
          openIssueCount: 0,
          sizeBytes: 0,
          pushedAt: null,
          owner: { id: "u1", username: "disha" },
        },
      ],
      nextCursor: null,
    });

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useUserReposQuery("disha"), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.items).toHaveLength(1);
    expect(result.current.data?.items[0]?.name).toBe("alpha");
  });

  it("invalidates user repos and public repos after useCreateRepoMutation succeeds", async () => {
    const queryClient = createQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    vi.spyOn(repoApi, "createRepo").mockResolvedValue({
      id: "r2",
      name: "beta",
      description: "",
      visibility: "private",
      defaultBranch: "main",
      topics: [],
      starCount: 0,
      openIssueCount: 0,
      sizeBytes: 0,
      pushedAt: null,
      owner: { id: "u1", username: "disha" },
    });

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useCreateRepoMutation("disha"), {
      wrapper,
    });

    await act(async () => {
      await result.current.mutateAsync({
        name: "beta",
        visibility: "private",
      });
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.repos.publicList(),
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.users.repos("disha"),
    });
  });

  it("defers useRepoDetailQuery until AuthProvider finishes loading and isolates cache by user", async () => {
    const queryClient = createQueryClient();
    const getRepoSpy = vi.spyOn(repoApi, "getRepo").mockResolvedValue({
      id: "r3",
      name: "secret-repo",
      description: "Private repo",
      visibility: "private",
      defaultBranch: "main",
      topics: [],
      starCount: 0,
      openIssueCount: 0,
      sizeBytes: 0,
      pushedAt: null,
      owner: { id: "u1", username: "disha" },
    });

    let authValue = makeAuthValue("loading");
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider value={authValue}>{children}</AuthContext.Provider>
      </QueryClientProvider>
    );

    const { result, rerender } = renderHook(
      () => useRepoDetailQuery("disha", "secret-repo"),
      { wrapper }
    );

    expect(result.current.isPending).toBe(true);
    expect(getRepoSpy).not.toHaveBeenCalled();

    authValue = makeAuthValue("authenticated", "u1");
    rerender();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getRepoSpy).toHaveBeenCalledTimes(1);
    expect(result.current.data?.visibility).toBe("private");
  });
});
