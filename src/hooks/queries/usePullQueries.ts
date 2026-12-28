import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../lib/queryKeys";
import {
  createPullRequest,
  getPullRequest,
  listPullRequests,
  mergePullRequest,
  updatePullRequest,
  type CreatePullRequestInput,
  type UpdatePullRequestInput,
} from "../../services/pullApi";
import type { PullRequestState } from "../../types/api";
import { useQueryAuthState } from "../useAuth";

export function usePullRequestsQuery(
  owner: string,
  name: string,
  state?: PullRequestState,
  enabled = true
) {
  const { authReady, authScope } = useQueryAuthState();
  return useQuery({
    queryKey: [...queryKeys.repos.pulls(owner, name, state ?? "all"), authScope],
    queryFn: () => listPullRequests(owner, name, { state, limit: 30 }),
    enabled: authReady && Boolean(owner && name && enabled),
  });
}

export function usePullRequestDetailQuery(
  owner: string,
  name: string,
  prNumber: number | null
) {
  const { authReady, authScope } = useQueryAuthState();
  return useQuery({
    queryKey: [...queryKeys.repos.pullDetail(owner, name, prNumber ?? 0), authScope],
    queryFn: () => getPullRequest(owner, name, prNumber!),
    enabled: authReady && Boolean(owner && name && prNumber),
  });
}

export function useCreatePullRequestMutation(owner: string, name: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePullRequestInput) => createPullRequest(owner, name, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["repos", "pulls", owner.trim().toLowerCase(), name],
      });
    },
  });
}

export function useUpdatePullRequestMutation(owner: string, name: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: { prNumber: number; input: UpdatePullRequestInput }) =>
      updatePullRequest(owner, name, params.prNumber, params.input),
    onSuccess: async (_pr, vars) => {
      await queryClient.invalidateQueries({
        queryKey: ["repos", "pulls", owner.trim().toLowerCase(), name],
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.repos.pullDetail(owner, name, vars.prNumber),
      });
    },
  });
}

export function useMergePullRequestMutation(owner: string, name: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (prNumber: number) => mergePullRequest(owner, name, prNumber),
    onSuccess: async (_pr, prNumber) => {
      await queryClient.invalidateQueries({
        queryKey: ["repos", "pulls", owner.trim().toLowerCase(), name],
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.repos.pullDetail(owner, name, prNumber),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.repos.branches(owner, name),
      });
    },
  });
}
