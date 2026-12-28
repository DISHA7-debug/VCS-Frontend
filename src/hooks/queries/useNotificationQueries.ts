import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../lib/queryKeys";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../services/notificationApi";
import { searchPlatform } from "../../services/searchApi";
import { useQueryAuthState } from "../useAuth";

export function useNotificationsQuery(enabled = true) {
  const { authReady, authScope } = useQueryAuthState();
  return useQuery({
    queryKey: [...queryKeys.notifications.list(false), authScope],
    queryFn: () => listNotifications({ limit: 20 }),
    enabled: authReady && enabled,
  });
}

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => markAllNotificationsRead(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useSearchPlatformQuery(
  q: string,
  type: "all" | "repos" | "users" = "all"
) {
  const { authReady, authScope } = useQueryAuthState();
  const trimmed = q.trim();
  return useQuery({
    queryKey: [...queryKeys.search.results(trimmed, type), authScope],
    queryFn: () => searchPlatform(trimmed, type),
    enabled: authReady && trimmed.length > 0,
  });
}
