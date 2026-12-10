import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../lib/queryKeys";
import { getPublicUser, getUserActivity, listUserRepos } from "../../services/userApi";

export function usePublicUserQuery(username?: string) {
  const normalized = username?.trim().toLowerCase() ?? "";
  return useQuery({
    queryKey: queryKeys.users.detail(normalized),
    queryFn: () => getPublicUser(normalized),
    enabled: normalized.length > 0,
  });
}

export function useUserReposQuery(username?: string) {
  const normalized = username?.trim().toLowerCase() ?? "";
  return useQuery({
    queryKey: queryKeys.users.repos(normalized),
    queryFn: () => listUserRepos(normalized, { limit: 50 }),
    enabled: normalized.length > 0,
  });
}

export function useUserActivityQuery(
  username?: string,
  params?: { from?: string; to?: string }
) {
  const normalized = username?.trim().toLowerCase() ?? "";
  return useQuery({
    queryKey: queryKeys.users.activity(normalized, params?.from, params?.to),
    queryFn: () => getUserActivity(normalized, params),
    enabled: normalized.length > 0,
  });
}
