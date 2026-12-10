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
  listPublicRepos,
  listRepoBranches,
  listRepoCommits,
  readRepoBlob,
  readRepoTree,
  updateRepo,
  type CreateRepoInput,
  type UpdateRepoInput,
} from "../../services/repoApi";

export function usePublicReposQuery(q?: string) {
  return useQuery({
    queryKey: queryKeys.repos.publicList(q),
    queryFn: () => listPublicRepos({ limit: 20, ...(q ? { q } : {}) }),
  });
}

export function useRepoDetailQuery(owner: string, name: string) {
  return useQuery({
    queryKey: queryKeys.repos.detail(owner, name),
    queryFn: () => getRepo(owner, name),
    enabled: Boolean(owner && name),
  });
}

export function useRepoBranchesQuery(owner: string, name: string) {
  return useQuery({
    queryKey: queryKeys.repos.branches(owner, name),
    queryFn: () => listRepoBranches(owner, name),
    enabled: Boolean(owner && name),
  });
}

export function useRepoCommitsInfiniteQuery(
  owner: string,
  name: string,
  branch?: string,
  enabled = true,
  limit = 10
) {
  return useInfiniteQuery({
    queryKey: queryKeys.repos.commits(owner, name, branch),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      listRepoCommits(owner, name, {
        branch,
        limit,
        ...(pageParam ? { cursor: pageParam } : {}),
      }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(owner && name && enabled),
  });
}

export function useRepoCommitDetailQuery(
  owner: string,
  name: string,
  hash: string | null
) {
  return useQuery({
    queryKey: queryKeys.repos.commitDetail(owner, name, hash ?? ""),
    queryFn: () => getRepoCommitDetail(owner, name, hash ?? ""),
    enabled: Boolean(owner && name && hash),
  });
}

export function useCompareRefsQuery(owner: string, name: string, range: string | null) {
  return useQuery({
    queryKey: queryKeys.repos.compare(owner, name, range ?? ""),
    queryFn: () => compareRepoRefs(owner, name, range ?? ""),
    enabled: Boolean(owner && name && range && range.includes("...")),
  });
}

export function useRepoTreeQuery(
  owner: string,
  name: string,
  ref: string,
  subPath: string,
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.repos.tree(owner, name, ref, subPath),
    queryFn: () => readRepoTree(owner, name, ref, subPath || undefined),
    enabled: Boolean(owner && name && ref && enabled),
  });
}

export function useRepoBlobQuery(
  owner: string,
  name: string,
  ref: string,
  filePath: string | null
) {
  return useQuery({
    queryKey: queryKeys.repos.blob(owner, name, ref, filePath ?? ""),
    queryFn: () => readRepoBlob(owner, name, ref, filePath ?? ""),
    enabled: Boolean(owner && name && ref && filePath),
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

  return useMutation({
    mutationFn: (input: UpdateRepoInput) => updateRepo(owner, name, input),
    onSuccess: async (updated) => {
      queryClient.setQueryData(queryKeys.repos.detail(owner, name), updated);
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
