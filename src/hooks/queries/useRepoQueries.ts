import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { queryKeys } from "../../lib/queryKeys";
import {
  compareRepoRefs,
  createRepo,
  deleteRepo,
  getRepo,
  getRepoCommitDetail,
  getRepoStar,
  listPublicRepos,
  listRepoBranches,
  listRepoCollaborators,
  listRepoCommits,
  readRepoBlob,
  readRepoTree,
  removeRepoCollaborator,
  starRepo,
  unstarRepo,
  updateRepo,
  upsertRepoCollaborator,
  type CreateRepoInput,
  type UpdateRepoInput,
} from "../../services/repoApi";
import { useQueryAuthState } from "../useAuth";

export function usePublicReposQuery(q?: string) {
  const { authReady, authScope } = useQueryAuthState();
  return useQuery({
    queryKey: [...queryKeys.repos.publicList(q), authScope],
    queryFn: () => listPublicRepos({ limit: 20, ...(q ? { q } : {}) }),
    enabled: authReady,
  });
}

export function useRepoDetailQuery(owner: string, name: string) {
  const { authReady, authScope } = useQueryAuthState();
  return useQuery({
    queryKey: [...queryKeys.repos.detail(owner, name), authScope],
    queryFn: () => getRepo(owner, name),
    enabled: authReady && Boolean(owner && name),
  });
}

export function useRepoBranchesQuery(owner: string, name: string) {
  const { authReady, authScope } = useQueryAuthState();
  return useQuery({
    queryKey: [...queryKeys.repos.branches(owner, name), authScope],
    queryFn: () => listRepoBranches(owner, name),
    enabled: authReady && Boolean(owner && name),
  });
}

export function useRepoCommitsInfiniteQuery(
  owner: string,
  name: string,
  branch?: string,
  enabled = true,
  limit = 10
) {
  const { authReady, authScope } = useQueryAuthState();
  return useInfiniteQuery({
    queryKey: [...queryKeys.repos.commits(owner, name, branch), authScope],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      listRepoCommits(owner, name, {
        branch,
        limit,
        ...(pageParam ? { cursor: pageParam } : {}),
      }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: authReady && Boolean(owner && name && enabled),
  });
}

export function useRepoCommitDetailQuery(
  owner: string,
  name: string,
  hash: string | null
) {
  const { authReady, authScope } = useQueryAuthState();
  return useQuery({
    queryKey: [...queryKeys.repos.commitDetail(owner, name, hash ?? ""), authScope],
    queryFn: () => getRepoCommitDetail(owner, name, hash ?? ""),
    enabled: authReady && Boolean(owner && name && hash),
  });
}

export function useCompareRefsQuery(owner: string, name: string, range: string | null) {
  const { authReady, authScope } = useQueryAuthState();
  return useQuery({
    queryKey: [...queryKeys.repos.compare(owner, name, range ?? ""), authScope],
    queryFn: () => compareRepoRefs(owner, name, range ?? ""),
    enabled: authReady && Boolean(owner && name && range && range.includes("...")),
  });
}

export function useRepoTreeQuery(
  owner: string,
  name: string,
  ref: string,
  subPath: string,
  enabled = true
) {
  const { authReady, authScope } = useQueryAuthState();
  return useQuery({
    queryKey: [...queryKeys.repos.tree(owner, name, ref, subPath), authScope],
    queryFn: () => readRepoTree(owner, name, ref, subPath || undefined),
    enabled: authReady && Boolean(owner && name && ref && enabled),
  });
}

export function useRepoBlobQuery(
  owner: string,
  name: string,
  ref: string,
  filePath: string | null
) {
  const { authReady, authScope } = useQueryAuthState();
  return useQuery({
    queryKey: [...queryKeys.repos.blob(owner, name, ref, filePath ?? ""), authScope],
    queryFn: () => readRepoBlob(owner, name, ref, filePath ?? ""),
    enabled: authReady && Boolean(owner && name && ref && filePath),
  });
}

export function useCreateRepoMutation(ownerUsername?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateRepoInput) => createRepo(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.repos.publicList() });
      if (ownerUsername) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.users.repos(ownerUsername),
        });
      }
    },
  });
}

export function useUpdateRepoMutation(owner: string, name: string) {
  const queryClient = useQueryClient();
  const { authScope } = useQueryAuthState();

  return useMutation({
    mutationFn: (input: UpdateRepoInput) => updateRepo(owner, name, input),
    onSuccess: async (updated) => {
      queryClient.setQueryData(
        [...queryKeys.repos.detail(owner, name), authScope],
        updated
      );
      await queryClient.invalidateQueries({
        queryKey: queryKeys.users.repos(owner),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.repos.publicList(),
      });
    },
  });
}

export function useDeleteRepoMutation(owner: string, name: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => deleteRepo(owner, name),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.users.repos(owner),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.repos.publicList(),
      });
      queryClient.removeQueries({
        queryKey: queryKeys.repos.detail(owner, name),
      });
    },
  });
}

export function useRepoStarQuery(owner: string, name: string) {
  const { authReady, authScope } = useQueryAuthState();
  return useQuery({
    queryKey: [...queryKeys.repos.star(owner, name), authScope],
    queryFn: () => getRepoStar(owner, name),
    enabled: authReady && Boolean(owner && name),
  });
}

export function useToggleRepoStarMutation(owner: string, name: string) {
  const queryClient = useQueryClient();
  const { authScope } = useQueryAuthState();

  return useMutation({
    mutationFn: (currentlyStarred: boolean) =>
      currentlyStarred ? unstarRepo(owner, name) : starRepo(owner, name),
    onSuccess: async (result) => {
      queryClient.setQueryData([...queryKeys.repos.star(owner, name), authScope], result);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.repos.detail(owner, name),
      });
      await queryClient.invalidateQueries({ queryKey: queryKeys.repos.publicList() });
    },
  });
}

export function useRepoCollaboratorsQuery(owner: string, name: string, enabled = true) {
  const { authReady, authScope } = useQueryAuthState();
  return useQuery({
    queryKey: [...queryKeys.repos.collaborators(owner, name), authScope],
    queryFn: () => listRepoCollaborators(owner, name),
    enabled: authReady && Boolean(owner && name && enabled),
  });
}

export function useUpsertCollaboratorMutation(owner: string, name: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: { username: string; role: "read" | "write" }) =>
      upsertRepoCollaborator(owner, name, params.username, params.role),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.repos.collaborators(owner, name),
      });
    },
  });
}

export function useRemoveCollaboratorMutation(owner: string, name: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (username: string) => removeRepoCollaborator(owner, name, username),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.repos.collaborators(owner, name),
      });
    },
  });
}
