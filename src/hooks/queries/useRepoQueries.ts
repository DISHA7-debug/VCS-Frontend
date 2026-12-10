import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../lib/queryKeys";
import {
  createRepo,
  listPublicRepos,
  type CreateRepoInput,
} from "../../services/repoApi";

export function usePublicReposQuery(q?: string) {
  return useQuery({
    queryKey: queryKeys.repos.publicList(q),
    queryFn: () => listPublicRepos({ limit: 20, ...(q ? { q } : {}) }),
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
