import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../useAuth";
import { queryKeys } from "../../lib/queryKeys";
import {
  createPersonalAccessToken,
  getMeProfile,
  listPersonalAccessTokens,
  listSessions,
  revokePersonalAccessToken,
  revokeSession,
  updateMeProfile,
} from "../../services/userApi";
import type { CreatePatPayload, UpdateMePayload } from "../../types/api";

export function useMeQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.account.me(),
    queryFn: getMeProfile,
    enabled,
  });
}

export function useUpdateMeMutation() {
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();

  return useMutation({
    mutationFn: (payload: UpdateMePayload) => updateMeProfile(payload),
    onSuccess: async (updatedUser, _variables, _ctx) => {
      queryClient.setQueryData(queryKeys.account.me(), updatedUser);
      await Promise.all([
        refreshUser(),
        queryClient.invalidateQueries({ queryKey: ["users"] }),
      ]);
    },
  });
}

export function useSessionsQuery() {
  return useQuery({
    queryKey: queryKeys.account.sessions(),
    queryFn: listSessions,
  });
}

export function useRevokeSessionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (familyId: string) => revokeSession(familyId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.account.sessions() });
    },
  });
}

export function useTokensQuery() {
  return useQuery({
    queryKey: queryKeys.account.tokens(),
    queryFn: listPersonalAccessTokens,
  });
}

export function useCreateTokenMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    // Only safe token metadata is cached in TanStack Query; the raw rsp_ token stays in caller state.
    mutationFn: (payload: CreatePatPayload) => createPersonalAccessToken(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.account.tokens() });
    },
  });
}

export function useRevokeTokenMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => revokePersonalAccessToken(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.account.tokens() });
    },
  });
}
