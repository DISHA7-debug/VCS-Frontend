import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../lib/queryKeys";
import {
  followUser,
  getPublicUser,
  getUserActivity,
  getUserFollow,
  listUserRepos,
  unfollowUser,
} from "../../services/userApi";
import { useQueryAuthState } from "../useAuth";

export function usePublicUserQuery(username?: string) {
  const { authReady, authScope } = useQueryAuthState();
  const normalized = username?.trim().toLowerCase() ?? "";
  return useQuery({
    queryKey: [...queryKeys.users.detail(normalized), authScope],
    queryFn: () => getPublicUser(normalized),
    enabled: authReady && normalized.length > 0,
  });
}

export function useUserReposQuery(username?: string) {
  const { authReady, authScope } = useQueryAuthState();
  const normalized = username?.trim().toLowerCase() ?? "";
  return useQuery({
    queryKey: [...queryKeys.users.repos(normalized), authScope],
    queryFn: () => listUserRepos(normalized, { limit: 50 }),
    enabled: authReady && normalized.length > 0,
  });
}

export function useUserActivityQuery(
  username?: string,
  params?: { from?: string; to?: string }
) {
  const { authReady, authScope } = useQueryAuthState();
  const normalized = username?.trim().toLowerCase() ?? "";
  return useQuery({
    queryKey: [
      ...queryKeys.users.activity(normalized, params?.from, params?.to),
      authScope,
    ],
    queryFn: () => getUserActivity(normalized, params),
    enabled: authReady && normalized.length > 0,
  });
}

export function useUserFollowQuery(username?: string) {
  const { authReady, authScope } = useQueryAuthState();
  const normalized = username?.trim().toLowerCase() ?? "";
  return useQuery({
    queryKey: [...queryKeys.users.follow(normalized), authScope],
    queryFn: () => getUserFollow(normalized),
    enabled: authReady && normalized.length > 0,
  });
}

export function useToggleUserFollowMutation(username: string) {
  const queryClient = useQueryClient();
  const normalized = username.trim().toLowerCase();

  return useMutation({
    mutationFn: (currentlyFollowing: boolean) =>
      currentlyFollowing ? unfollowUser(normalized) : followUser(normalized),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.users.follow(normalized),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.users.detail(normalized),
      });
    },
  });
}
