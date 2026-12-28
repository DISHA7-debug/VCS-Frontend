import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../lib/queryKeys";
import {
  createIssueComment,
  createRepoIssue,
  deleteIssueComment,
  deleteRepoIssue,
  listIssueComments,
  listRepoIssues,
  updateRepoIssue,
  type CreateIssueInput,
  type UpdateIssueInput,
} from "../../services/issueApi";
import { useQueryAuthState } from "../useAuth";

export function useRepoIssuesQuery(
  owner: string,
  name: string,
  state?: "open" | "closed"
) {
  const { authReady, authScope } = useQueryAuthState();
  return useQuery({
    queryKey: [...queryKeys.repos.issues(owner, name, state ?? "all"), authScope],
    queryFn: () => listRepoIssues(owner, name, { state, limit: 50 }),
    enabled: authReady && Boolean(owner && name),
  });
}

export function useCreateIssueMutation(owner: string, name: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateIssueInput) => createRepoIssue(owner, name, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["repos", "issues", owner.trim().toLowerCase(), name],
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.repos.detail(owner, name),
      });
    },
  });
}

export function useUpdateIssueMutation(owner: string, name: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: { issueNumber: number; input: UpdateIssueInput }) =>
      updateRepoIssue(owner, name, params.issueNumber, params.input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["repos", "issues", owner.trim().toLowerCase(), name],
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.repos.detail(owner, name),
      });
    },
  });
}

export function useDeleteIssueMutation(owner: string, name: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (issueNumber: number) => deleteRepoIssue(owner, name, issueNumber),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["repos", "issues", owner.trim().toLowerCase(), name],
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.repos.detail(owner, name),
      });
    },
  });
}

export function useIssueCommentsQuery(
  owner: string,
  name: string,
  issueNumber: number | null
) {
  const { authReady, authScope } = useQueryAuthState();
  return useQuery({
    queryKey: [
      ...queryKeys.repos.issueComments(owner, name, issueNumber ?? 0),
      authScope,
    ],
    queryFn: () => listIssueComments(owner, name, issueNumber!),
    enabled: authReady && Boolean(owner && name && issueNumber),
  });
}

export function useCreateIssueCommentMutation(
  owner: string,
  name: string,
  issueNumber: number
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => createIssueComment(owner, name, issueNumber, body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.repos.issueComments(owner, name, issueNumber),
      });
    },
  });
}

export function useDeleteIssueCommentMutation(
  owner: string,
  name: string,
  issueNumber: number
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (commentId: string) =>
      deleteIssueComment(owner, name, issueNumber, commentId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.repos.issueComments(owner, name, issueNumber),
      });
    },
  });
}
