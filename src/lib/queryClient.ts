import { QueryClient } from "@tanstack/react-query";
import { toApiClientError } from "./apiClient";

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          const apiErr = toApiClientError(error);
          if (apiErr.status >= 400 && apiErr.status < 500 && apiErr.status !== 408) {
            return false;
          }
          return failureCount < 1;
        },
      },
    },
  });
}

export const appQueryClient = createQueryClient();
