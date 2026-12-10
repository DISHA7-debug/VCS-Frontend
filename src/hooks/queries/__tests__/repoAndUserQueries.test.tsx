import React from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createQueryClient } from "../../../lib/queryClient";
import { queryKeys } from "../../../lib/queryKeys";
import * as repoApi from "../../../services/repoApi";
import * as userApi from "../../../services/userApi";
import { useCreateRepoMutation } from "../useRepoQueries";
import { useUserReposQuery } from "../useUserQueries";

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
});
